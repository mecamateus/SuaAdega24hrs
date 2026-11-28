-- =====================================================================
-- SuaAdega24hrs — schema inicial
-- Postgres (Supabase). Multi-tenant por coluna tenant_id + Row Level Security.
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------
-- Tipos
-- ---------------------------------------------------------------------
create type papel_usuario as enum ('dono', 'gerente', 'estoquista', 'vendedor', 'entregador');
create type canal_venda as enum ('balcao', 'pdv', 'totem', 'site', 'app', 'ifood', '99food', 'uber');
create type status_pedido as enum ('pendente', 'confirmado', 'em_preparo', 'pronto', 'em_rota', 'entregue', 'cancelado');
create type tipo_entrega as enum ('retirada', 'entrega');
create type forma_pagamento as enum ('dinheiro', 'pix', 'credito', 'debito');
create type tipo_movimentacao as enum ('entrada', 'saida', 'perda', 'venda', 'estorno', 'ajuste', 'transferencia');
create type tipo_veiculo as enum ('moto', 'bicicleta', 'carro', 'a_pe');
create type plataforma_marketplace as enum ('ifood', '99food', 'uber');

-- ---------------------------------------------------------------------
-- Tenants (cada adega/distribuidora cliente)
-- ---------------------------------------------------------------------
create table tenants (
  id              uuid primary key default gen_random_uuid(),
  slug            text not null unique check (slug ~ '^[a-z0-9-]{3,40}$'),
  nome            text not null,
  cnpj            text,
  telefone        text,
  whatsapp        text,
  logo_url        text,
  cor_primaria    text not null default '#f59e0b',
  aberto_24h      boolean not null default true,
  horario         jsonb,                       -- usado quando aberto_24h = false
  taxa_entrega    numeric(10,2) not null default 0,
  pedido_minimo   numeric(10,2) not null default 0,
  raio_entrega_km numeric(5,2),
  ativo           boolean not null default true,
  created_at      timestamptz not null default now()
);

create table lojas (
  id         uuid primary key default gen_random_uuid(),
  tenant_id  uuid not null references tenants(id) on delete cascade,
  nome       text not null,
  endereco   jsonb not null default '{}'::jsonb, -- {logradouro, numero, bairro, cidade, uf, cep}
  principal  boolean not null default false,
  created_at timestamptz not null default now()
);
create unique index lojas_uma_principal on lojas(tenant_id) where principal;

-- Equipe: vínculo usuário (auth.users) <-> tenant com papel
create table membros (
  user_id    uuid not null references auth.users(id) on delete cascade,
  tenant_id  uuid not null references tenants(id) on delete cascade,
  papel      papel_usuario not null,
  nome       text not null,
  ativo      boolean not null default true,
  desconto_max_pct numeric(5,2) not null default 0,
  created_at timestamptz not null default now(),
  primary key (user_id, tenant_id)
);

-- Equipe da plataforma (Perfil 6 da documentação original)
create table admins_plataforma (
  user_id uuid primary key references auth.users(id) on delete cascade
);

-- ---------------------------------------------------------------------
-- Catálogo
-- ---------------------------------------------------------------------
create table categorias (
  id        uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  nome      text not null,
  slug      text not null,
  icone     text,
  ordem     int not null default 0,
  unique (tenant_id, slug)
);

create table fornecedores (
  id        uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  nome      text not null,
  cnpj      text,
  telefone  text,
  contato   text
);

create table produtos (
  id                uuid primary key default gen_random_uuid(),
  tenant_id         uuid not null references tenants(id) on delete cascade,
  categoria_id      uuid references categorias(id) on delete set null,
  fornecedor_id     uuid references fornecedores(id) on delete set null,
  nome              text not null,
  slug              text not null,
  sku               text,                      -- código interno da adega
  marca             text,
  descricao         text,
  ean               text,
  volume_ml         int,
  teor_alcoolico    numeric(4,1),              -- % ABV; null/0 = sem álcool
  embalagem         text,                      -- lata, long neck, garrafa, pack...
  unidades_por_pack int not null default 1,
  retornavel        boolean not null default false,
  vende_gelada      boolean not null default false,
  preco             numeric(10,2) not null check (preco >= 0),
  preco_promocional numeric(10,2) check (preco_promocional is null or preco_promocional >= 0),
  custo             numeric(10,2),
  imagem_url        text,
  imagem_credito    text,                      -- autor/licença da foto, quando não é da própria adega
  imagem_credito_url text,
  destaque          boolean not null default false,
  ativo             boolean not null default true,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  unique (tenant_id, slug)
);
create index produtos_tenant_categoria on produtos(tenant_id, categoria_id) where ativo;
create unique index produtos_tenant_ean on produtos(tenant_id, ean) where ean is not null;
create unique index produtos_tenant_sku on produtos(tenant_id, sku) where sku is not null;

-- ---------------------------------------------------------------------
-- Estoque (saldo único por loja, compartilhado por todos os canais)
-- ---------------------------------------------------------------------
create table estoque (
  tenant_id  uuid not null references tenants(id) on delete cascade,
  loja_id    uuid not null references lojas(id) on delete cascade,
  produto_id uuid not null references produtos(id) on delete cascade,
  quantidade int not null default 0 check (quantidade >= 0),
  minimo     int not null default 0 check (minimo >= 0),
  updated_at timestamptz not null default now(),
  primary key (loja_id, produto_id)
);
create index estoque_tenant on estoque(tenant_id);

create table movimentacoes_estoque (
  id          bigint generated always as identity primary key,
  tenant_id   uuid not null references tenants(id) on delete cascade,
  loja_id     uuid not null references lojas(id) on delete cascade,
  produto_id  uuid not null references produtos(id) on delete cascade,
  tipo        tipo_movimentacao not null,
  quantidade  int not null,                    -- positivo entra, negativo sai
  saldo_apos  int not null,
  pedido_id   uuid,
  usuario_id  uuid references auth.users(id),
  observacao  text,
  created_at  timestamptz not null default now()
);
create index movimentacoes_tenant_data on movimentacoes_estoque(tenant_id, created_at desc);

-- ---------------------------------------------------------------------
-- Entregadores (módulo opcional)
-- ---------------------------------------------------------------------
create table entregadores (
  id           uuid primary key default gen_random_uuid(),
  tenant_id    uuid not null references tenants(id) on delete cascade,
  user_id      uuid references auth.users(id) on delete set null,
  nome         text not null,
  telefone     text not null,
  veiculo      tipo_veiculo not null,
  placa        text,
  carga_max_kg numeric(6,1) not null,
  disponivel   boolean not null default false,
  ativo        boolean not null default true,
  created_at   timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Pedidos (todos os canais)
-- ---------------------------------------------------------------------
create table pedidos (
  id               uuid primary key default gen_random_uuid(),
  numero           bigint generated always as identity,
  tenant_id        uuid not null references tenants(id) on delete cascade,
  loja_id          uuid not null references lojas(id),
  canal            canal_venda not null,
  status           status_pedido not null default 'pendente',
  cliente_id       uuid references auth.users(id),
  cliente_nome     text,
  cliente_telefone text,
  tipo_entrega     tipo_entrega not null default 'retirada',
  endereco_entrega jsonb,
  forma_pagamento  forma_pagamento not null,
  troco_para       numeric(10,2),
  subtotal         numeric(10,2) not null,
  desconto         numeric(10,2) not null default 0,
  taxa_entrega     numeric(10,2) not null default 0,
  total            numeric(10,2) not null,
  observacao       text,
  entregador_id    uuid references entregadores(id),
  externo_id       text,                        -- id do pedido no iFood/99Food/Uber
  operador_id      uuid references auth.users(id),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index pedidos_tenant_data on pedidos(tenant_id, created_at desc);
create index pedidos_tenant_status on pedidos(tenant_id, status);
create unique index pedidos_externo on pedidos(tenant_id, canal, externo_id) where externo_id is not null;

create table itens_pedido (
  id             bigint generated always as identity primary key,
  pedido_id      uuid not null references pedidos(id) on delete cascade,
  produto_id     uuid not null references produtos(id),
  nome           text not null,                 -- snapshot do nome na hora da venda
  preco_unitario numeric(10,2) not null,
  quantidade     int not null check (quantidade > 0),
  gelada         boolean not null default false
);
create index itens_pedido_pedido on itens_pedido(pedido_id);

create table integracoes_marketplace (
  tenant_id   uuid not null references tenants(id) on delete cascade,
  plataforma  plataforma_marketplace not null,
  ativo       boolean not null default false,
  merchant_id text,
  -- credenciais ficam no Supabase Vault; aqui só a referência
  segredo_ref text,
  primary key (tenant_id, plataforma)
);

-- ---------------------------------------------------------------------
-- Helpers de autorização
-- ---------------------------------------------------------------------
create or replace function eh_membro(p_tenant uuid, p_papeis papel_usuario[] default null)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from membros m
    where m.user_id = auth.uid()
      and m.tenant_id = p_tenant
      and m.ativo
      and (p_papeis is null or m.papel = any(p_papeis))
  );
$$;

create or replace function eh_admin_plataforma()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from admins_plataforma where user_id = auth.uid());
$$;

-- updated_at automático
create or replace function tocar_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end; $$;
create trigger produtos_updated before update on produtos for each row execute function tocar_updated_at();
create trigger pedidos_updated  before update on pedidos  for each row execute function tocar_updated_at();
create trigger estoque_updated  before update on estoque  for each row execute function tocar_updated_at();

-- ---------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------
alter table tenants                 enable row level security;
alter table lojas                   enable row level security;
alter table membros                 enable row level security;
alter table admins_plataforma       enable row level security;
alter table categorias              enable row level security;
alter table fornecedores            enable row level security;
alter table produtos                enable row level security;
alter table estoque                 enable row level security;
alter table movimentacoes_estoque   enable row level security;
alter table entregadores            enable row level security;
alter table pedidos                 enable row level security;
alter table itens_pedido            enable row level security;
alter table integracoes_marketplace enable row level security;

-- Vitrine pública (site, totem, app do cliente)
create policy tenants_publico    on tenants    for select using (ativo or eh_membro(id) or eh_admin_plataforma());
create policy lojas_publico      on lojas      for select using (true);
create policy categorias_publico on categorias for select using (true);
create policy produtos_publico   on produtos   for select using (ativo or eh_membro(tenant_id));
create policy estoque_publico    on estoque    for select using (true); -- disponibilidade é pública

-- Gestão
create policy tenants_dono      on tenants    for update using (eh_membro(id, '{dono}'));
create policy tenants_plataforma on tenants   for all    using (eh_admin_plataforma());
create policy lojas_gestao      on lojas      for all using (eh_membro(tenant_id, '{dono,gerente}'));
create policy categorias_gestao on categorias for all using (eh_membro(tenant_id, '{dono,gerente}'));
create policy produtos_gestao   on produtos   for all using (eh_membro(tenant_id, '{dono,gerente}'));
create policy fornecedores_eq   on fornecedores for all using (eh_membro(tenant_id, '{dono,gerente,estoquista}'));

create policy membros_proprio   on membros for select using (user_id = auth.uid() or eh_membro(tenant_id, '{dono,gerente}'));
create policy membros_gestao    on membros for all    using (eh_membro(tenant_id, '{dono}'));
create policy admins_proprio    on admins_plataforma for select using (user_id = auth.uid());

-- Estoque só muda via funções (ajustar_estoque / criar_pedido); leitura das movimentações pela equipe
create policy estoque_minimo    on estoque for update using (eh_membro(tenant_id, '{dono,gerente,estoquista}'));
-- direto na tabela só dá para mudar o estoque mínimo; quantidade só pelas funções (com histórico)
revoke update on estoque from anon, authenticated;
grant update (minimo) on estoque to authenticated;
create policy movs_equipe       on movimentacoes_estoque for select using (eh_membro(tenant_id));

create policy entregadores_gestao on entregadores for all    using (eh_membro(tenant_id, '{dono,gerente}'));
create policy entregadores_proprio on entregadores for select using (user_id = auth.uid());

create policy pedidos_equipe    on pedidos for select using (eh_membro(tenant_id));
create policy pedidos_status    on pedidos for update using (eh_membro(tenant_id, '{dono,gerente,vendedor}'));
-- valores do pedido nunca mudam pela API; a equipe só move o status
revoke update on pedidos from anon, authenticated;
grant update (status, observacao) on pedidos to authenticated;
create policy pedidos_cliente   on pedidos for select using (cliente_id = auth.uid());
create policy pedidos_entregador on pedidos for select using (
  exists (select 1 from entregadores e where e.user_id = auth.uid() and e.tenant_id = pedidos.tenant_id and e.ativo)
  and tipo_entrega = 'entrega' and status in ('pronto', 'em_rota')
);
create policy itens_visiveis    on itens_pedido for select using (
  exists (select 1 from pedidos p where p.id = itens_pedido.pedido_id)  -- herda a RLS de pedidos
);

create policy integracoes_dono  on integracoes_marketplace for all using (eh_membro(tenant_id, '{dono}'));

-- ---------------------------------------------------------------------
-- Regras de negócio (transacionais)
-- ---------------------------------------------------------------------

-- Cria um pedido de qualquer canal com baixa atômica de estoque.
-- Preços SEMPRE vêm do banco, nunca do cliente.
-- p_itens: [{"produto_id": uuid, "quantidade": int, "gelada": bool}]
create or replace function criar_pedido(
  p_tenant_slug     text,
  p_canal           canal_venda,
  p_itens           jsonb,
  p_forma_pagamento forma_pagamento,
  p_tipo_entrega    tipo_entrega default 'retirada',
  p_cliente         jsonb default null,       -- {nome, telefone}
  p_endereco        jsonb default null,
  p_troco_para      numeric default null,
  p_desconto        numeric default 0,
  p_observacao      text default null
) returns table (pedido_id uuid, numero bigint, total numeric)
language plpgsql security definer set search_path = public as $$
declare
  v_tenant   tenants%rowtype;
  v_loja     uuid;
  v_pedido   uuid;
  v_numero   bigint;
  v_subtotal numeric(10,2) := 0;
  v_taxa     numeric(10,2) := 0;
  v_total    numeric(10,2);
  v_item     jsonb;
  v_prod     produtos%rowtype;
  v_qtd      int;
  v_saldo    int;
  v_desc_max numeric;
begin
  select * into v_tenant from tenants where slug = p_tenant_slug and ativo;
  if not found then raise exception 'Adega não encontrada ou inativa'; end if;

  -- Canais internos exigem alguém da equipe logado
  if p_canal in ('balcao', 'pdv') and not eh_membro(v_tenant.id, '{dono,gerente,vendedor}') then
    raise exception 'Somente a equipe pode registrar vendas no balcão/PDV';
  end if;

  if jsonb_typeof(p_itens) <> 'array' or jsonb_array_length(p_itens) = 0 then
    raise exception 'Pedido sem itens';
  end if;

  select id into v_loja from lojas where tenant_id = v_tenant.id and principal limit 1;
  if v_loja is null then raise exception 'Adega sem loja principal configurada'; end if;

  insert into pedidos (tenant_id, loja_id, canal, status, cliente_id, cliente_nome, cliente_telefone,
                       tipo_entrega, endereco_entrega, forma_pagamento, troco_para,
                       subtotal, total, observacao, operador_id)
  values (v_tenant.id, v_loja, p_canal,
          case when p_canal in ('balcao', 'pdv') then 'entregue'::status_pedido else 'pendente' end,
          auth.uid(), p_cliente->>'nome', p_cliente->>'telefone',
          p_tipo_entrega, p_endereco, p_forma_pagamento, p_troco_para,
          0, 0, p_observacao,
          case when p_canal in ('balcao', 'pdv') then auth.uid() end)
  returning id, pedidos.numero into v_pedido, v_numero;

  for v_item in select * from jsonb_array_elements(p_itens) loop
    v_qtd := (v_item->>'quantidade')::int;
    if v_qtd is null or v_qtd <= 0 or v_qtd > 999 then raise exception 'Quantidade inválida'; end if;

    select * into v_prod from produtos
     where id = (v_item->>'produto_id')::uuid and tenant_id = v_tenant.id and ativo;
    if not found then raise exception 'Produto indisponível'; end if;

    -- trava a linha de estoque: duas vendas simultâneas não passam do saldo
    update estoque set quantidade = quantidade - v_qtd
     where loja_id = v_loja and produto_id = v_prod.id and quantidade >= v_qtd
     returning quantidade into v_saldo;
    if not found then raise exception 'Estoque insuficiente para %', v_prod.nome; end if;

    insert into movimentacoes_estoque (tenant_id, loja_id, produto_id, tipo, quantidade, saldo_apos, pedido_id, usuario_id)
    values (v_tenant.id, v_loja, v_prod.id, 'venda', -v_qtd, v_saldo, v_pedido, auth.uid());

    insert into itens_pedido (pedido_id, produto_id, nome, preco_unitario, quantidade, gelada)
    values (v_pedido, v_prod.id, v_prod.nome, coalesce(v_prod.preco_promocional, v_prod.preco), v_qtd,
            coalesce((v_item->>'gelada')::boolean, false) and v_prod.vende_gelada);

    v_subtotal := v_subtotal + coalesce(v_prod.preco_promocional, v_prod.preco) * v_qtd;
  end loop;

  if p_tipo_entrega = 'entrega' then
    if p_endereco is null then raise exception 'Endereço de entrega obrigatório'; end if;
    v_taxa := v_tenant.taxa_entrega;
  end if;

  if p_canal in ('site', 'app') and v_subtotal < v_tenant.pedido_minimo then
    raise exception 'Pedido mínimo de R$ %', v_tenant.pedido_minimo;
  end if;

  -- desconto só pela equipe, dentro do limite do perfil
  if coalesce(p_desconto, 0) > 0 then
    select desconto_max_pct into v_desc_max from membros
     where user_id = auth.uid() and tenant_id = v_tenant.id and ativo;
    if v_desc_max is null or p_desconto > round(v_subtotal * v_desc_max / 100, 2) then
      raise exception 'Desconto acima do permitido';
    end if;
  end if;

  v_total := v_subtotal - coalesce(p_desconto, 0) + v_taxa;
  update pedidos set subtotal = v_subtotal, desconto = coalesce(p_desconto, 0),
                     taxa_entrega = v_taxa, total = v_total
   where id = v_pedido;

  return query select v_pedido, v_numero, v_total;
end; $$;

-- Cancela e devolve o estoque
create or replace function cancelar_pedido(p_pedido uuid, p_motivo text default null)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_p pedidos%rowtype;
  v_i record;
  v_saldo int;
begin
  select * into v_p from pedidos where id = p_pedido for update;
  if not found then raise exception 'Pedido não encontrado'; end if;
  if not eh_membro(v_p.tenant_id, '{dono,gerente,vendedor}') then raise exception 'Sem permissão'; end if;
  if v_p.status in ('cancelado', 'entregue') then raise exception 'Pedido já finalizado'; end if;

  for v_i in select produto_id, sum(quantidade) q from itens_pedido where pedido_id = p_pedido group by produto_id loop
    update estoque set quantidade = quantidade + v_i.q
     where loja_id = v_p.loja_id and produto_id = v_i.produto_id
     returning quantidade into v_saldo;
    insert into movimentacoes_estoque (tenant_id, loja_id, produto_id, tipo, quantidade, saldo_apos, pedido_id, usuario_id, observacao)
    values (v_p.tenant_id, v_p.loja_id, v_i.produto_id, 'estorno', v_i.q, v_saldo, p_pedido, auth.uid(), p_motivo);
  end loop;

  update pedidos set status = 'cancelado', observacao = concat_ws(' | ', observacao, p_motivo) where id = p_pedido;
end; $$;

-- Entrada, perda, ajuste manual de estoque
create or replace function movimentar_estoque(
  p_produto uuid, p_tipo tipo_movimentacao, p_quantidade int, p_observacao text default null
) returns int language plpgsql security definer set search_path = public as $$
declare
  v_prod  produtos%rowtype;
  v_loja  uuid;
  v_delta int;
  v_saldo int;
begin
  select * into v_prod from produtos where id = p_produto;
  if not found or not eh_membro(v_prod.tenant_id, '{dono,gerente,estoquista}') then
    raise exception 'Sem permissão';
  end if;
  if p_tipo not in ('entrada', 'saida', 'perda', 'ajuste') then raise exception 'Tipo inválido'; end if;

  select id into v_loja from lojas where tenant_id = v_prod.tenant_id and principal limit 1;
  v_delta := case when p_tipo = 'entrada' then abs(p_quantidade)
                  when p_tipo = 'ajuste'  then p_quantidade
                  else -abs(p_quantidade) end;

  insert into estoque (tenant_id, loja_id, produto_id, quantidade)
  values (v_prod.tenant_id, v_loja, p_produto, greatest(v_delta, 0))
  on conflict (loja_id, produto_id) do update set quantidade = estoque.quantidade + v_delta
  returning quantidade into v_saldo;

  insert into movimentacoes_estoque (tenant_id, loja_id, produto_id, tipo, quantidade, saldo_apos, usuario_id, observacao)
  values (v_prod.tenant_id, v_loja, p_produto, p_tipo, v_delta, v_saldo, auth.uid(), p_observacao);
  return v_saldo;
end; $$;

-- Entregador pega um pedido pronto (primeiro que clicar leva)
create or replace function aceitar_entrega(p_pedido uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_ent entregadores%rowtype;
begin
  select e.* into v_ent from entregadores e join pedidos p on p.tenant_id = e.tenant_id
   where p.id = p_pedido and e.user_id = auth.uid() and e.ativo and e.disponivel;
  if not found then raise exception 'Fique disponível para aceitar entregas'; end if;

  update pedidos set entregador_id = v_ent.id, status = 'em_rota'
   where id = p_pedido and status = 'pronto' and tipo_entrega = 'entrega' and entregador_id is null;
  if not found then raise exception 'Pedido já foi pego por outro entregador'; end if;
end; $$;

create or replace function concluir_entrega(p_pedido uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  update pedidos p set status = 'entregue'
    from entregadores e
   where p.id = p_pedido and p.entregador_id = e.id and e.user_id = auth.uid() and p.status = 'em_rota';
  if not found then raise exception 'Entrega não encontrada'; end if;
end; $$;

-- Entregador fica disponível/indisponível ("login de turno")
create or replace function definir_disponibilidade(p_disponivel boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  update entregadores set disponivel = p_disponivel where user_id = auth.uid() and ativo;
  if not found then raise exception 'Usuário não é entregador ativo'; end if;
end; $$;

-- Execução das funções
revoke all on function criar_pedido, cancelar_pedido, movimentar_estoque, aceitar_entrega, concluir_entrega, definir_disponibilidade from public;
grant execute on function criar_pedido to anon, authenticated;
grant execute on function cancelar_pedido, movimentar_estoque, aceitar_entrega, concluir_entrega, definir_disponibilidade to authenticated;

-- ---------------------------------------------------------------------
-- Relatórios
-- ---------------------------------------------------------------------
create or replace view vendas_por_dia with (security_invoker = true) as
select tenant_id, date_trunc('day', created_at at time zone 'America/Sao_Paulo')::date as dia,
       canal, count(*) as pedidos, sum(total) as faturamento
  from pedidos where status <> 'cancelado'
 group by 1, 2, 3;

create or replace view estoque_baixo with (security_invoker = true) as
select e.tenant_id, e.loja_id, p.id as produto_id, p.nome, e.quantidade, e.minimo
  from estoque e join produtos p on p.id = e.produto_id
 where e.quantidade <= e.minimo and p.ativo;

-- Tempo real: estoque e pedidos aparecem na hora em todos os canais
alter publication supabase_realtime add table estoque, pedidos;
