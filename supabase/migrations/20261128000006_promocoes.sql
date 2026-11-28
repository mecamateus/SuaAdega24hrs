-- =====================================================================
-- SuaAdega24hrs — promoções com preço, quantidade e prazo
--  * promoção vale para todas as filiais (loja_id nulo, cadastrada pela matriz) ou para uma filial
--  * tem um lote de unidades: quando vende tudo, sai da promoção sozinha ("esgotada")
--  * pode ter data de fim: passou, sai da promoção ("prazo")
--  * o pedido usa o preço promocional só nas unidades que restam no lote; o resto sai a preço cheio
--  * cancelamento/pagamento recusado devolve as unidades ao lote
-- =====================================================================

create table promocoes (
  id                 uuid primary key default gen_random_uuid(),
  tenant_id          uuid not null references tenants(id) on delete cascade,
  produto_id         uuid not null references produtos(id) on delete cascade,
  loja_id            uuid references lojas(id) on delete cascade,      -- null = todas as filiais
  preco              numeric(10,2) not null check (preco > 0),
  quantidade         int not null check (quantidade > 0),               -- unidades do lote promocional
  vendidas           int not null default 0 check (vendidas >= 0),
  inicio             timestamptz not null default now(),
  fim                timestamptz,                                       -- null = até acabar o lote
  encerrada_em       timestamptz,
  motivo_encerramento text check (motivo_encerramento in ('esgotada', 'prazo', 'manual', 'substituida')),
  criado_por         uuid references auth.users(id),
  created_at         timestamptz not null default now(),
  check (vendidas <= quantidade),
  check (fim is null or fim > inicio)
);
create index promocoes_tenant on promocoes(tenant_id, created_at desc);
-- uma promoção aberta por produto em cada escopo (rede ou filial)
create unique index promocoes_uma_aberta on promocoes(produto_id, coalesce(loja_id, '00000000-0000-0000-0000-000000000000'::uuid))
  where encerrada_em is null;

alter table itens_pedido add column promocao_id uuid references promocoes(id);

-- a promoção substitui o antigo campo fixo
update produtos set preco_promocional = null where preco_promocional is not null;

alter table promocoes enable row level security;
create policy promocoes_publico on promocoes for select using (true);   -- a vitrine mostra as ofertas

-- Promoção vigente de um produto numa filial: a de menor preço entre a da filial e a da rede
create or replace view promocoes_vigentes with (security_invoker = true) as
select distinct on (p.produto_id, l.id)
       p.id, p.tenant_id, p.produto_id, l.id as loja_id, p.loja_id as escopo_loja_id, p.preco,
       p.quantidade, p.vendidas, p.quantidade - p.vendidas as restantes, p.inicio, p.fim
  from promocoes p
  join lojas l on l.tenant_id = p.tenant_id and l.tipo = 'filial' and (p.loja_id is null or p.loja_id = l.id)
 where p.encerrada_em is null and p.vendidas < p.quantidade and p.inicio <= now() and (p.fim is null or p.fim > now())
 order by p.produto_id, l.id, p.preco, p.loja_id nulls last;

-- ---------------------------------------------------------------------
-- Cadastro e encerramento
-- ---------------------------------------------------------------------
create or replace function criar_promocao(
  p_produto uuid, p_loja uuid, p_preco numeric, p_quantidade int, p_fim timestamptz default null, p_inicio timestamptz default now()
) returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_prod produtos%rowtype;
  v_id   uuid;
begin
  select * into v_prod from produtos where id = p_produto and ativo;
  if not found then raise exception 'Produto não encontrado'; end if;
  if p_loja is null then
    if not eh_matriz(v_prod.tenant_id) then raise exception 'Só a matriz cria promoção para todas as filiais'; end if;
  elsif not pode_na_loja(p_loja, '{dono,admin_matriz,admin_filial,gerente}') then
    raise exception 'Sem permissão nesta filial';
  end if;
  if p_preco is null or p_preco <= 0 or p_preco >= v_prod.preco then raise exception 'O preço promocional precisa ser menor que o preço normal (R$ %)', v_prod.preco; end if;
  if p_quantidade is null or p_quantidade <= 0 or p_quantidade > 100000 then raise exception 'Informe quantas unidades entram na promoção'; end if;
  if p_fim is not null and p_fim <= greatest(now(), coalesce(p_inicio, now())) then raise exception 'A data de fim precisa ser no futuro'; end if;

  -- substitui a promoção aberta do mesmo produto no mesmo escopo
  update promocoes set encerrada_em = now(), motivo_encerramento = 'substituida'
   where produto_id = p_produto and encerrada_em is null and loja_id is not distinct from p_loja;

  insert into promocoes (tenant_id, produto_id, loja_id, preco, quantidade, inicio, fim, criado_por)
  values (v_prod.tenant_id, p_produto, p_loja, round(p_preco, 2), p_quantidade, coalesce(p_inicio, now()), p_fim, auth.uid())
  returning id into v_id;
  return v_id;
end; $$;

create or replace function encerrar_promocao(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_p promocoes%rowtype;
begin
  select * into v_p from promocoes where id = p_id for update;
  if not found then raise exception 'Promoção não encontrada'; end if;
  if not (eh_matriz(v_p.tenant_id) or (v_p.loja_id is not null and pode_na_loja(v_p.loja_id, '{admin_filial,gerente}'))) then
    raise exception 'Sem permissão';
  end if;
  update promocoes set encerrada_em = now(), motivo_encerramento = 'manual' where id = p_id and encerrada_em is null;
end; $$;

-- Rodar pelo pg_cron: fecha as promoções que passaram do prazo
create or replace function encerrar_promocoes_vencidas() returns int language sql security definer set search_path = public as $$
  with x as (
    update promocoes set encerrada_em = fim, motivo_encerramento = 'prazo'
     where encerrada_em is null and fim is not null and fim <= now() returning 1)
  select count(*)::int from x;
$$;

-- Devolve ao lote as unidades promocionais de um pedido cancelado/recusado (reabre se tinha esgotado)
create or replace function devolver_promocoes(p_pedido uuid) returns void language plpgsql security definer set search_path = public as $$
declare v_i record;
begin
  for v_i in select promocao_id, sum(quantidade) q from itens_pedido where pedido_id = p_pedido and promocao_id is not null group by promocao_id loop
    update promocoes set vendidas = greatest(0, vendidas - v_i.q) where id = v_i.promocao_id;
    begin
      update promocoes set encerrada_em = null, motivo_encerramento = null
       where id = v_i.promocao_id and motivo_encerramento = 'esgotada' and (fim is null or fim > now());
    exception when unique_violation then
      null; -- já abriram outra promoção para o produto: esta continua encerrada
    end;
  end loop;
end; $$;

-- ---------------------------------------------------------------------
-- Pedido aplica a promoção vigente da filial, unidade a unidade do lote
-- ---------------------------------------------------------------------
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
  v_promo    promocoes%rowtype;
  v_qtd      int;
  v_qpromo   int;
  v_saldo    int;
  v_gelada   boolean;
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
    select * into v_prod from produtos where id = (v_item->>'produto_id')::uuid and tenant_id = v_tenant.id and ativo
       and (loja_exclusiva_id is null or loja_exclusiva_id = v_loja.id);
    if not found then raise exception 'Produto indisponível'; end if;
    v_gelada := coalesce((v_item->>'gelada')::boolean, false) and v_prod.vende_gelada;

    update estoque set quantidade = quantidade - v_qtd
     where loja_id = v_loja.id and produto_id = v_prod.id and quantidade >= v_qtd
     returning quantidade into v_saldo;
    if not found then raise exception 'Estoque insuficiente para % nesta filial', v_prod.nome; end if;
    insert into movimentacoes_estoque (tenant_id, loja_id, produto_id, tipo, quantidade, saldo_apos, pedido_id, usuario_id)
    values (v_tenant.id, v_loja.id, v_prod.id, 'venda', -v_qtd, v_saldo, v_pedido, auth.uid());

    -- promoção vigente (trava o lote: duas compras simultâneas não passam do total)
    select p.* into v_promo from promocoes p
     where p.produto_id = v_prod.id and p.tenant_id = v_tenant.id and (p.loja_id is null or p.loja_id = v_loja.id)
       and p.encerrada_em is null and p.vendidas < p.quantidade and p.inicio <= now() and (p.fim is null or p.fim > now())
     order by p.preco, p.loja_id nulls last limit 1
       for update;
    v_qpromo := case when found then least(v_qtd, v_promo.quantidade - v_promo.vendidas) else 0 end;

    if v_qpromo > 0 then
      insert into itens_pedido (pedido_id, produto_id, nome, preco_unitario, quantidade, gelada, promocao_id)
      values (v_pedido, v_prod.id, v_prod.nome, v_promo.preco, v_qpromo, v_gelada, v_promo.id);
      update promocoes set vendidas = vendidas + v_qpromo,
             encerrada_em = case when vendidas + v_qpromo >= quantidade then now() end,
             motivo_encerramento = case when vendidas + v_qpromo >= quantidade then 'esgotada' end
       where id = v_promo.id;
      v_subtotal := v_subtotal + v_promo.preco * v_qpromo;
    end if;
    if v_qtd > v_qpromo then
      insert into itens_pedido (pedido_id, produto_id, nome, preco_unitario, quantidade, gelada)
      values (v_pedido, v_prod.id, v_prod.nome, v_prod.preco, v_qtd - v_qpromo, v_gelada);
      v_subtotal := v_subtotal + v_prod.preco * (v_qtd - v_qpromo);
    end if;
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

-- Cancelamento e pagamento recusado também devolvem as unidades da promoção
create or replace function cancelar_pedido(p_pedido uuid, p_motivo text default null)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_p pedidos%rowtype;
  v_i record;
  v_saldo int;
begin
  select * into v_p from pedidos where id = p_pedido for update;
  if not found then raise exception 'Pedido não encontrado'; end if;
  if not pode_na_loja(v_p.loja_id, '{dono,admin_matriz,admin_filial,gerente,vendedor}') then raise exception 'Sem permissão'; end if;
  if v_p.status in ('cancelado', 'entregue') then raise exception 'Pedido já finalizado'; end if;

  for v_i in select produto_id, sum(quantidade) q from itens_pedido where pedido_id = p_pedido group by produto_id loop
    update estoque set quantidade = quantidade + v_i.q where loja_id = v_p.loja_id and produto_id = v_i.produto_id
     returning quantidade into v_saldo;
    insert into movimentacoes_estoque (tenant_id, loja_id, produto_id, tipo, quantidade, saldo_apos, pedido_id, usuario_id, observacao)
    values (v_p.tenant_id, v_p.loja_id, v_i.produto_id, 'estorno', v_i.q, v_saldo, p_pedido, auth.uid(), p_motivo);
  end loop;
  perform devolver_promocoes(p_pedido);
  update pedidos set status = 'cancelado',
                     status_pagamento = case when status_pagamento = 'pago' then 'estornado'::status_pagamento else status_pagamento end,
                     observacao = concat_ws(' | ', observacao, p_motivo)
   where id = p_pedido;
end; $$;

create or replace function registrar_pagamento(p_pedido uuid, p_gateway text, p_gateway_id text, p_aprovado boolean)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_p pedidos%rowtype;
  v_i record;
  v_saldo int;
begin
  select * into v_p from pedidos where id = p_pedido for update;
  if not found then raise exception 'Pedido não encontrado'; end if;
  if v_p.status_pagamento <> 'aguardando' then return; end if;

  if p_aprovado then
    update pedidos set status_pagamento = 'pago', pago_em = now(), status = 'confirmado', gateway = p_gateway, gateway_id = p_gateway_id
     where id = p_pedido;
  else
    for v_i in select produto_id, sum(quantidade) q from itens_pedido where pedido_id = p_pedido group by produto_id loop
      update estoque set quantidade = quantidade + v_i.q where loja_id = v_p.loja_id and produto_id = v_i.produto_id
       returning quantidade into v_saldo;
      insert into movimentacoes_estoque (tenant_id, loja_id, produto_id, tipo, quantidade, saldo_apos, pedido_id, observacao)
      values (v_p.tenant_id, v_p.loja_id, v_i.produto_id, 'estorno', v_i.q, v_saldo, p_pedido, 'Pagamento não aprovado');
    end loop;
    perform devolver_promocoes(p_pedido);
    update pedidos set status_pagamento = 'recusado', status = 'cancelado', gateway = p_gateway, gateway_id = p_gateway_id
     where id = p_pedido;
  end if;
end; $$;

revoke all on function criar_promocao, encerrar_promocao, encerrar_promocoes_vencidas, devolver_promocoes from public;
grant execute on function criar_promocao, encerrar_promocao to authenticated;
grant execute on function encerrar_promocoes_vencidas to service_role;

alter publication supabase_realtime add table promocoes;
