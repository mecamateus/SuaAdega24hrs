-- =====================================================================
-- SuaAdega24hrs — matriz e filiais
--  * a empresa (tenant) tem uma MATRIZ (centro de distribuição) e N FILIAIS
--  * cada filial tem estoque próprio e loja online própria (/f/<slug>)
--  * a filial pede reposição à matriz; a matriz envia; a filial confirma o recebimento
--  * acessos: cliente (público), admin_filial (uma filial), admin_matriz (todas)
--  * pagamento online (Pix, cartão, NuPay) antes do pedido ir para a filial
-- =====================================================================

-- (os novos valores de enum ficam em 20261128000002_novos_papeis.sql: o Postgres não deixa usar
--  um valor de enum na mesma transação em que ele foi criado)

create type tipo_loja as enum ('matriz', 'filial');
create type status_pagamento as enum ('nao_se_aplica', 'aguardando', 'pago', 'recusado', 'expirado', 'estornado');
create type status_solicitacao as enum ('pendente', 'enviada', 'recebida', 'recusada', 'cancelada');

-- ---------------------------------------------------------------------
-- Lojas viram matriz/filiais com configuração própria
-- ---------------------------------------------------------------------
alter table lojas
  add column slug          text,
  add column tipo          tipo_loja not null default 'filial',
  add column whatsapp      text,
  add column telefone      text,
  add column chave_pix     text,
  add column taxa_entrega  numeric(10,2),          -- null = usa a da empresa
  add column pedido_minimo numeric(10,2),
  add column ativo         boolean not null default true;

update lojas set tipo = 'matriz' where principal;
update lojas set slug = 'loja-' || left(id::text, 8) where slug is null;
alter table lojas alter column slug set not null;
alter table lojas add constraint lojas_slug_formato check (slug ~ '^[a-z0-9-]{2,40}$');
create unique index lojas_tenant_slug on lojas(tenant_id, slug);
create unique index lojas_uma_matriz on lojas(tenant_id) where tipo = 'matriz';

-- Membro pode ficar preso a uma filial (admin_filial, vendedor, estoquista...)
-- loja_id null = acesso à empresa toda (admin_matriz / dono)
alter table membros add column loja_id uuid references lojas(id) on delete set null;

-- ---------------------------------------------------------------------
-- Pagamento online
-- ---------------------------------------------------------------------
alter table pedidos
  add column status_pagamento status_pagamento not null default 'nao_se_aplica',
  add column gateway          text,               -- 'simulado', 'mercadopago', 'ebanx'...
  add column gateway_id       text,
  add column pix_copia_cola   text,
  add column pago_em          timestamptz,
  add column expira_em        timestamptz;
create index pedidos_loja_data on pedidos(loja_id, created_at desc);
create unique index pedidos_gateway on pedidos(gateway, gateway_id) where gateway_id is not null;

-- ---------------------------------------------------------------------
-- Solicitações de reposição (filial -> matriz)
-- ---------------------------------------------------------------------
create table solicitacoes_estoque (
  id            uuid primary key default gen_random_uuid(),
  numero        bigint generated always as identity,
  tenant_id     uuid not null references tenants(id) on delete cascade,
  loja_id       uuid not null references lojas(id) on delete cascade,   -- filial que pede
  origem_id     uuid not null references lojas(id),                      -- matriz que envia
  status        status_solicitacao not null default 'pendente',
  observacao    text,
  resposta      text,
  solicitado_por uuid references auth.users(id),
  enviado_por    uuid references auth.users(id),
  recebido_por   uuid references auth.users(id),
  created_at    timestamptz not null default now(),
  enviada_em    timestamptz,
  recebida_em   timestamptz,
  check (loja_id <> origem_id)
);
create index solicitacoes_tenant_status on solicitacoes_estoque(tenant_id, status, created_at desc);

create table itens_solicitacao (
  solicitacao_id uuid not null references solicitacoes_estoque(id) on delete cascade,
  produto_id     uuid not null references produtos(id),
  quantidade     int not null check (quantidade > 0),   -- pedida
  enviada        int check (enviada >= 0),              -- definida pela matriz ao enviar
  primary key (solicitacao_id, produto_id)
);

-- ---------------------------------------------------------------------
-- Autorização por loja
-- ---------------------------------------------------------------------
-- Pode agir na loja? admin_matriz/dono (loja_id null) agem em todas; os demais só na sua.
create or replace function pode_na_loja(p_loja uuid, p_papeis papel_usuario[] default null)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from membros m join lojas l on l.tenant_id = m.tenant_id
     where m.user_id = auth.uid() and m.ativo and l.id = p_loja
       and (m.loja_id is null or m.loja_id = p_loja)
       and (p_papeis is null or m.papel = any(p_papeis))
  );
$$;

create or replace function eh_matriz(p_tenant uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from membros m where m.user_id = auth.uid() and m.ativo and m.tenant_id = p_tenant
       and m.loja_id is null and m.papel in ('dono', 'admin_matriz')
  );
$$;

alter table solicitacoes_estoque enable row level security;
alter table itens_solicitacao    enable row level security;

create policy solicitacoes_ver on solicitacoes_estoque for select using (pode_na_loja(loja_id) or eh_matriz(tenant_id));
create policy itens_solic_ver  on itens_solicitacao for select using (
  exists (select 1 from solicitacoes_estoque s where s.id = itens_solicitacao.solicitacao_id)
);

-- Pedidos e movimentações: a equipe de uma filial só enxerga a própria filial
drop policy pedidos_equipe on pedidos;
create policy pedidos_equipe on pedidos for select using (pode_na_loja(loja_id));
drop policy pedidos_status on pedidos;
create policy pedidos_status on pedidos for update using (pode_na_loja(loja_id, '{dono,admin_matriz,admin_filial,gerente,vendedor}'));
drop policy movs_equipe on movimentacoes_estoque;
create policy movs_equipe on movimentacoes_estoque for select using (pode_na_loja(loja_id));
drop policy estoque_minimo on estoque;
create policy estoque_minimo on estoque for update using (pode_na_loja(loja_id, '{dono,admin_matriz,admin_filial,gerente,estoquista}'));

-- Cadastro de filiais: só a matriz; a filial edita a própria configuração
drop policy lojas_gestao on lojas;
create policy lojas_matriz on lojas for all using (eh_matriz(tenant_id)) with check (eh_matriz(tenant_id));
create policy lojas_filial on lojas for update using (pode_na_loja(id, '{admin_filial,gerente}'));
-- a filial não muda o próprio slug, tipo nem status (gatilho abaixo)
create or replace function proteger_loja() returns trigger language plpgsql as $$
begin
  if not eh_matriz(old.tenant_id) and (new.slug <> old.slug or new.tipo <> old.tipo or new.ativo <> old.ativo or new.tenant_id <> old.tenant_id) then
    raise exception 'Somente a matriz altera slug, tipo ou status da filial';
  end if;
  return new;
end; $$;
create trigger lojas_proteger before update on lojas for each row execute function proteger_loja();

-- Equipe: a matriz gerencia todos; o admin da filial vê a equipe da filial
drop policy membros_proprio on membros;
create policy membros_proprio on membros for select using (
  user_id = auth.uid() or eh_matriz(tenant_id) or (loja_id is not null and pode_na_loja(loja_id, '{admin_filial}'))
);
drop policy membros_gestao on membros;
create policy membros_gestao on membros for all using (eh_matriz(tenant_id) or eh_membro(tenant_id, '{dono}'));

-- ---------------------------------------------------------------------
-- Funções de negócio
-- ---------------------------------------------------------------------

-- Estoque manual agora diz em qual loja
drop function movimentar_estoque(uuid, tipo_movimentacao, int, text);
create or replace function movimentar_estoque(
  p_loja uuid, p_produto uuid, p_tipo tipo_movimentacao, p_quantidade int, p_observacao text default null
) returns int language plpgsql security definer set search_path = public as $$
declare
  v_loja  lojas%rowtype;
  v_delta int;
  v_saldo int;
begin
  select * into v_loja from lojas where id = p_loja;
  if not found or not pode_na_loja(p_loja, '{dono,admin_matriz,admin_filial,gerente,estoquista}') then
    raise exception 'Sem permissão nesta loja';
  end if;
  if not exists (select 1 from produtos where id = p_produto and tenant_id = v_loja.tenant_id) then
    raise exception 'Produto não pertence à empresa';
  end if;
  if p_tipo not in ('entrada', 'saida', 'perda', 'ajuste') then raise exception 'Tipo inválido'; end if;
  if p_quantidade = 0 or abs(p_quantidade) > 100000 then raise exception 'Quantidade inválida'; end if;

  v_delta := case when p_tipo = 'entrada' then abs(p_quantidade)
                  when p_tipo = 'ajuste'  then p_quantidade
                  else -abs(p_quantidade) end;

  insert into estoque (tenant_id, loja_id, produto_id, quantidade)
  values (v_loja.tenant_id, p_loja, p_produto, greatest(v_delta, 0))
  on conflict (loja_id, produto_id) do update set quantidade = estoque.quantidade + v_delta
  returning quantidade into v_saldo;   -- check (quantidade >= 0) barra saída maior que o saldo

  insert into movimentacoes_estoque (tenant_id, loja_id, produto_id, tipo, quantidade, saldo_apos, usuario_id, observacao)
  values (v_loja.tenant_id, p_loja, p_produto, p_tipo, v_delta, v_saldo, auth.uid(), p_observacao);
  return v_saldo;
end; $$;

-- Filial pede reposição à matriz. p_itens: [{"produto_id": uuid, "quantidade": int}]
create or replace function solicitar_estoque(p_loja uuid, p_itens jsonb, p_observacao text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_loja   lojas%rowtype;
  v_matriz uuid;
  v_id     uuid;
  v_item   jsonb;
begin
  select * into v_loja from lojas where id = p_loja and ativo;
  if not found or not pode_na_loja(p_loja, '{dono,admin_matriz,admin_filial,gerente,estoquista}') then
    raise exception 'Sem permissão nesta loja';
  end if;
  if v_loja.tipo = 'matriz' then raise exception 'A matriz não solicita a si mesma'; end if;
  select id into v_matriz from lojas where tenant_id = v_loja.tenant_id and tipo = 'matriz';
  if v_matriz is null then raise exception 'Empresa sem matriz cadastrada'; end if;
  if jsonb_typeof(p_itens) <> 'array' or jsonb_array_length(p_itens) = 0 then raise exception 'Solicitação sem itens'; end if;

  insert into solicitacoes_estoque (tenant_id, loja_id, origem_id, observacao, solicitado_por)
  values (v_loja.tenant_id, p_loja, v_matriz, left(p_observacao, 500), auth.uid())
  returning id into v_id;

  for v_item in select * from jsonb_array_elements(p_itens) loop
    if (v_item->>'quantidade')::int is null or (v_item->>'quantidade')::int <= 0 then raise exception 'Quantidade inválida'; end if;
    if not exists (select 1 from produtos where id = (v_item->>'produto_id')::uuid and tenant_id = v_loja.tenant_id) then
      raise exception 'Produto inválido';
    end if;
    insert into itens_solicitacao (solicitacao_id, produto_id, quantidade)
    values (v_id, (v_item->>'produto_id')::uuid, (v_item->>'quantidade')::int)
    on conflict (solicitacao_id, produto_id) do update set quantidade = itens_solicitacao.quantidade + excluded.quantidade;
  end loop;
  return v_id;
end; $$;

-- Matriz envia (total ou parcial): baixa do estoque da matriz agora; entra na filial quando ela confirmar.
-- p_enviadas: [{"produto_id": uuid, "quantidade": int}] — omitido = envia tudo que foi pedido
create or replace function enviar_solicitacao(p_id uuid, p_enviadas jsonb default null, p_resposta text default null)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_s     solicitacoes_estoque%rowtype;
  v_i     itens_solicitacao%rowtype;
  v_qtd   int;
  v_saldo int;
begin
  select * into v_s from solicitacoes_estoque where id = p_id for update;
  if not found or not eh_matriz(v_s.tenant_id) then raise exception 'Sem permissão'; end if;
  if v_s.status <> 'pendente' then raise exception 'Solicitação já respondida'; end if;

  for v_i in select * from itens_solicitacao where solicitacao_id = p_id loop
    v_qtd := coalesce(
      (select (e->>'quantidade')::int from jsonb_array_elements(coalesce(p_enviadas, '[]'::jsonb)) e
        where (e->>'produto_id')::uuid = v_i.produto_id),
      case when p_enviadas is null then v_i.quantidade else 0 end);
    if v_qtd < 0 then raise exception 'Quantidade inválida'; end if;
    update itens_solicitacao set enviada = v_qtd where solicitacao_id = p_id and produto_id = v_i.produto_id;
    continue when v_qtd = 0;

    update estoque set quantidade = quantidade - v_qtd
     where loja_id = v_s.origem_id and produto_id = v_i.produto_id and quantidade >= v_qtd
     returning quantidade into v_saldo;
    if not found then
      raise exception 'Matriz sem saldo de %', (select nome from produtos where id = v_i.produto_id);
    end if;
    insert into movimentacoes_estoque (tenant_id, loja_id, produto_id, tipo, quantidade, saldo_apos, usuario_id, observacao)
    values (v_s.tenant_id, v_s.origem_id, v_i.produto_id, 'transferencia', -v_qtd, v_saldo, auth.uid(),
            'Envio para filial — solicitação #' || v_s.numero);
  end loop;

  update solicitacoes_estoque set status = 'enviada', enviada_em = now(), enviado_por = auth.uid(), resposta = left(p_resposta, 500)
   where id = p_id;
end; $$;

create or replace function recusar_solicitacao(p_id uuid, p_resposta text)
returns void language plpgsql security definer set search_path = public as $$
declare v_s solicitacoes_estoque%rowtype;
begin
  select * into v_s from solicitacoes_estoque where id = p_id for update;
  if not found then raise exception 'Solicitação não encontrada'; end if;
  if v_s.status <> 'pendente' then raise exception 'Solicitação já respondida'; end if;
  if eh_matriz(v_s.tenant_id) then
    update solicitacoes_estoque set status = 'recusada', resposta = left(p_resposta, 500) where id = p_id;
  elsif pode_na_loja(v_s.loja_id, '{admin_filial,gerente,estoquista}') then
    update solicitacoes_estoque set status = 'cancelada', resposta = left(p_resposta, 500) where id = p_id;
  else
    raise exception 'Sem permissão';
  end if;
end; $$;

-- Filial confirma que a mercadoria chegou: entra no estoque da filial
create or replace function receber_solicitacao(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_s     solicitacoes_estoque%rowtype;
  v_i     itens_solicitacao%rowtype;
  v_saldo int;
begin
  select * into v_s from solicitacoes_estoque where id = p_id for update;
  if not found or not pode_na_loja(v_s.loja_id, '{dono,admin_matriz,admin_filial,gerente,estoquista}') then
    raise exception 'Sem permissão';
  end if;
  if v_s.status <> 'enviada' then raise exception 'Solicitação não está em trânsito'; end if;

  for v_i in select * from itens_solicitacao where solicitacao_id = p_id and coalesce(enviada, 0) > 0 loop
    insert into estoque (tenant_id, loja_id, produto_id, quantidade)
    values (v_s.tenant_id, v_s.loja_id, v_i.produto_id, v_i.enviada)
    on conflict (loja_id, produto_id) do update set quantidade = estoque.quantidade + excluded.quantidade
    returning quantidade into v_saldo;
    insert into movimentacoes_estoque (tenant_id, loja_id, produto_id, tipo, quantidade, saldo_apos, usuario_id, observacao)
    values (v_s.tenant_id, v_s.loja_id, v_i.produto_id, 'transferencia', v_i.enviada, v_saldo, auth.uid(),
            'Recebido da matriz — solicitação #' || v_s.numero);
  end loop;

  update solicitacoes_estoque set status = 'recebida', recebida_em = now(), recebido_por = auth.uid() where id = p_id;
end; $$;

-- Pedido agora nasce numa filial específica; online exige pagamento antes de ir para a separação
drop function criar_pedido(text, canal_venda, jsonb, forma_pagamento, tipo_entrega, jsonb, jsonb, numeric, numeric, text);
create or replace function criar_pedido(
  p_tenant_slug     text,
  p_loja_slug       text,
  p_canal           canal_venda,
  p_itens           jsonb,
  p_forma_pagamento forma_pagamento,
  p_tipo_entrega    tipo_entrega default 'retirada',
  p_cliente         jsonb default null,
  p_endereco        jsonb default null,
  p_troco_para      numeric default null,
  p_desconto        numeric default 0,
  p_observacao      text default null
) returns table (pedido_id uuid, numero bigint, total numeric)
language plpgsql security definer set search_path = public as $$
declare
  v_tenant   tenants%rowtype;
  v_loja     lojas%rowtype;
  v_online   boolean := p_canal in ('site', 'app');
  v_pedido   uuid;
  v_numero   bigint;
  v_subtotal numeric(10,2) := 0;
  v_taxa     numeric(10,2) := 0;
  v_minimo   numeric(10,2);
  v_total    numeric(10,2);
  v_item     jsonb;
  v_prod     produtos%rowtype;
  v_qtd      int;
  v_saldo    int;
  v_desc_max numeric;
begin
  select * into v_tenant from tenants where slug = p_tenant_slug and ativo;
  if not found then raise exception 'Empresa não encontrada ou inativa'; end if;
  select * into v_loja from lojas where tenant_id = v_tenant.id and slug = p_loja_slug and ativo;
  if not found then raise exception 'Filial não encontrada'; end if;
  if v_loja.tipo = 'matriz' and v_online then raise exception 'A matriz não vende online; escolha uma filial'; end if;

  if p_canal in ('balcao', 'pdv') and not pode_na_loja(v_loja.id, '{dono,admin_matriz,admin_filial,gerente,vendedor}') then
    raise exception 'Somente a equipe da filial pode registrar vendas no balcão/PDV';
  end if;
  if v_online and p_forma_pagamento not in ('pix', 'credito', 'nupay') then
    raise exception 'No site o pagamento é online: Pix, cartão de crédito ou NuPay';
  end if;
  if jsonb_typeof(p_itens) <> 'array' or jsonb_array_length(p_itens) = 0 then raise exception 'Pedido sem itens'; end if;

  insert into pedidos (tenant_id, loja_id, canal, status, cliente_id, cliente_nome, cliente_telefone,
                       tipo_entrega, endereco_entrega, forma_pagamento, troco_para, subtotal, total, observacao,
                       operador_id, status_pagamento, expira_em)
  values (v_tenant.id, v_loja.id, p_canal,
          case when p_canal in ('balcao', 'pdv') then 'entregue'::status_pedido else 'pendente' end,
          auth.uid(), p_cliente->>'nome', p_cliente->>'telefone',
          p_tipo_entrega, p_endereco, p_forma_pagamento, p_troco_para, 0, 0, p_observacao,
          case when p_canal in ('balcao', 'pdv') then auth.uid() end,
          case when v_online then 'aguardando'::status_pagamento else 'nao_se_aplica' end,
          case when v_online then now() + interval '30 minutes' end)
  returning id, pedidos.numero into v_pedido, v_numero;

  for v_item in select * from jsonb_array_elements(p_itens) loop
    v_qtd := (v_item->>'quantidade')::int;
    if v_qtd is null or v_qtd <= 0 or v_qtd > 999 then raise exception 'Quantidade inválida'; end if;
    select * into v_prod from produtos where id = (v_item->>'produto_id')::uuid and tenant_id = v_tenant.id and ativo;
    if not found then raise exception 'Produto indisponível'; end if;

    -- reserva no estoque DA FILIAL (devolvido se o pagamento expirar/for recusado)
    update estoque set quantidade = quantidade - v_qtd
     where loja_id = v_loja.id and produto_id = v_prod.id and quantidade >= v_qtd
     returning quantidade into v_saldo;
    if not found then raise exception 'Estoque insuficiente para % nesta filial', v_prod.nome; end if;

    insert into movimentacoes_estoque (tenant_id, loja_id, produto_id, tipo, quantidade, saldo_apos, pedido_id, usuario_id)
    values (v_tenant.id, v_loja.id, v_prod.id, 'venda', -v_qtd, v_saldo, v_pedido, auth.uid());
    insert into itens_pedido (pedido_id, produto_id, nome, preco_unitario, quantidade, gelada)
    values (v_pedido, v_prod.id, v_prod.nome, coalesce(v_prod.preco_promocional, v_prod.preco), v_qtd,
            coalesce((v_item->>'gelada')::boolean, false) and v_prod.vende_gelada);
    v_subtotal := v_subtotal + coalesce(v_prod.preco_promocional, v_prod.preco) * v_qtd;
  end loop;

  if p_tipo_entrega = 'entrega' then
    if p_endereco is null then raise exception 'Endereço de entrega obrigatório'; end if;
    v_taxa := coalesce(v_loja.taxa_entrega, v_tenant.taxa_entrega);
  end if;
  v_minimo := coalesce(v_loja.pedido_minimo, v_tenant.pedido_minimo);
  if v_online and v_subtotal < v_minimo then raise exception 'Pedido mínimo de R$ %', v_minimo; end if;

  if coalesce(p_desconto, 0) > 0 then
    select desconto_max_pct into v_desc_max from membros where user_id = auth.uid() and tenant_id = v_tenant.id and ativo;
    if v_desc_max is null or p_desconto > round(v_subtotal * v_desc_max / 100, 2) then raise exception 'Desconto acima do permitido'; end if;
  end if;

  v_total := v_subtotal - coalesce(p_desconto, 0) + v_taxa;
  update pedidos set subtotal = v_subtotal, desconto = coalesce(p_desconto, 0), taxa_entrega = v_taxa, total = v_total
   where id = v_pedido;
  return query select v_pedido, v_numero, v_total;
end; $$;

-- Chamada SOMENTE pelo servidor (webhook do gateway, com a service role): confirma ou recusa o pagamento.
create or replace function registrar_pagamento(p_pedido uuid, p_gateway text, p_gateway_id text, p_aprovado boolean)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_p pedidos%rowtype;
  v_i record;
  v_saldo int;
begin
  select * into v_p from pedidos where id = p_pedido for update;
  if not found then raise exception 'Pedido não encontrado'; end if;
  if v_p.status_pagamento <> 'aguardando' then return; end if;   -- idempotente: webhooks repetem

  if p_aprovado then
    update pedidos set status_pagamento = 'pago', pago_em = now(), status = 'confirmado',
                       gateway = p_gateway, gateway_id = p_gateway_id
     where id = p_pedido;
  else
    for v_i in select produto_id, sum(quantidade) q from itens_pedido where pedido_id = p_pedido group by produto_id loop
      update estoque set quantidade = quantidade + v_i.q where loja_id = v_p.loja_id and produto_id = v_i.produto_id
       returning quantidade into v_saldo;
      insert into movimentacoes_estoque (tenant_id, loja_id, produto_id, tipo, quantidade, saldo_apos, pedido_id, observacao)
      values (v_p.tenant_id, v_p.loja_id, v_i.produto_id, 'estorno', v_i.q, v_saldo, p_pedido, 'Pagamento não aprovado');
    end loop;
    update pedidos set status_pagamento = 'recusado', status = 'cancelado', gateway = p_gateway, gateway_id = p_gateway_id
     where id = p_pedido;
  end if;
end; $$;

-- Pedidos online não pagos em 30 min devolvem a reserva de estoque (agendar com pg_cron a cada 5 min:
--   select cron.schedule('expirar-pagamentos', '*/5 * * * *', 'select expirar_pagamentos()');)
create or replace function expirar_pagamentos() returns int language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_n int := 0;
begin
  for v_id in select id from pedidos where status_pagamento = 'aguardando' and expira_em < now() loop
    perform registrar_pagamento(v_id, null, null, false);
    update pedidos set status_pagamento = 'expirado' where id = v_id;
    v_n := v_n + 1;
  end loop;
  return v_n;
end; $$;

-- Relatório consolidado por filial (a RLS de pedidos decide o que cada um enxerga)
create or replace view vendas_por_loja with (security_invoker = true) as
select p.tenant_id, p.loja_id, l.nome as loja,
       date_trunc('day', p.created_at at time zone 'America/Sao_Paulo')::date as dia,
       count(*) as pedidos, sum(p.total) as faturamento
  from pedidos p join lojas l on l.id = p.loja_id
 where p.status <> 'cancelado' and p.status_pagamento in ('pago', 'nao_se_aplica')
 group by 1, 2, 3, 4;

revoke all on function movimentar_estoque(uuid, uuid, tipo_movimentacao, int, text), solicitar_estoque, enviar_solicitacao,
  recusar_solicitacao, receber_solicitacao, registrar_pagamento, expirar_pagamentos, pode_na_loja, eh_matriz from public;
revoke all on function criar_pedido(text, text, canal_venda, jsonb, forma_pagamento, tipo_entrega, jsonb, jsonb, numeric, numeric, text) from public;
grant execute on function criar_pedido(text, text, canal_venda, jsonb, forma_pagamento, tipo_entrega, jsonb, jsonb, numeric, numeric, text) to anon, authenticated;
grant execute on function movimentar_estoque(uuid, uuid, tipo_movimentacao, int, text), solicitar_estoque, enviar_solicitacao,
  recusar_solicitacao, receber_solicitacao, pode_na_loja, eh_matriz to authenticated;
grant execute on function registrar_pagamento, expirar_pagamentos to service_role;

alter publication supabase_realtime add table solicitacoes_estoque;
