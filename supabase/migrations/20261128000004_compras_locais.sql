-- =====================================================================
-- SuaAdega24hrs — compras locais das filiais com nota fiscal obrigatória
--  * a filial compra de fornecedor local e lança a compra com a NOTA (foto, PDF ou foto do cupom)
--  * pode cadastrar produto novo na compra; o produto nasce exclusivo daquela filial
--  * toda entrada de mercadoria comprada passa por aqui (com nota) — a matriz vê tudo
-- =====================================================================

-- Produto cadastrado por uma filial fica só no catálogo dela (null = catálogo da rede)
alter table produtos
  add column loja_exclusiva_id uuid references lojas(id) on delete set null,
  add column criado_por        uuid references auth.users(id);

create table compras (
  id               uuid primary key default gen_random_uuid(),
  numero           bigint generated always as identity,
  tenant_id        uuid not null references tenants(id) on delete cascade,
  loja_id          uuid not null references lojas(id) on delete cascade,
  fornecedor       text not null check (length(fornecedor) between 2 and 120),
  fornecedor_cnpj  text,
  numero_nota      text,
  data_compra      date not null default current_date,
  valor_total      numeric(12,2) not null check (valor_total >= 0),
  -- arquivo no Storage (bucket privado notas-fiscais): <tenant>/<loja>/<uuid>.<ext>
  nota_path        text not null,
  nota_tipo        text not null check (nota_tipo in ('image/jpeg', 'image/png', 'image/webp', 'application/pdf')),
  observacao       text,
  registrado_por   uuid references auth.users(id),
  created_at       timestamptz not null default now()
);
create index compras_tenant_data on compras(tenant_id, created_at desc);
create index compras_loja_data on compras(loja_id, created_at desc);

create table itens_compra (
  compra_id      uuid not null references compras(id) on delete cascade,
  produto_id     uuid not null references produtos(id),
  quantidade     int not null check (quantidade > 0),
  custo_unitario numeric(10,2) not null check (custo_unitario >= 0),
  produto_novo   boolean not null default false,
  primary key (compra_id, produto_id)
);

alter table movimentacoes_estoque add column compra_id uuid references compras(id);
create index movimentacoes_compra on movimentacoes_estoque(compra_id) where compra_id is not null;

alter table compras      enable row level security;
alter table itens_compra enable row level security;
create policy compras_ver on compras for select using (pode_na_loja(loja_id) or eh_matriz(tenant_id));
create policy itens_compra_ver on itens_compra for select using (exists (select 1 from compras c where c.id = itens_compra.compra_id));

-- Vitrine: produto exclusivo aparece só na loja online da própria filial (filtro na consulta:
--   loja_exclusiva_id is null or loja_exclusiva_id = <filial>)

-- ---------------------------------------------------------------------
-- Entrada "comprada" agora só pela compra com nota. O lançamento manual fica para
-- perda, saída avulsa e ajuste de inventário (todos visíveis à matriz).
-- ---------------------------------------------------------------------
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
  -- só a matriz lança entrada direta (o CD recebe do fornecedor); filial usa registrar_compra
  if p_tipo = 'entrada' and not (v_loja.tipo = 'matriz' and eh_matriz(v_loja.tenant_id)) then
    raise exception 'Entrada de mercadoria na filial é pela compra com nota fiscal';
  end if;
  if p_tipo not in ('entrada', 'saida', 'perda', 'ajuste') then raise exception 'Tipo inválido'; end if;
  if p_quantidade = 0 or abs(p_quantidade) > 100000 then raise exception 'Quantidade inválida'; end if;
  if p_tipo in ('perda', 'ajuste', 'saida') and coalesce(length(trim(p_observacao)), 0) < 3 then
    raise exception 'Informe o motivo';
  end if;

  v_delta := case when p_tipo = 'entrada' then abs(p_quantidade)
                  when p_tipo = 'ajuste'  then p_quantidade
                  else -abs(p_quantidade) end;

  insert into estoque (tenant_id, loja_id, produto_id, quantidade)
  values (v_loja.tenant_id, p_loja, p_produto, greatest(v_delta, 0))
  on conflict (loja_id, produto_id) do update set quantidade = estoque.quantidade + v_delta
  returning quantidade into v_saldo;

  insert into movimentacoes_estoque (tenant_id, loja_id, produto_id, tipo, quantidade, saldo_apos, usuario_id, observacao)
  values (v_loja.tenant_id, p_loja, p_produto, p_tipo, v_delta, v_saldo, auth.uid(), p_observacao);
  return v_saldo;
end; $$;

-- Registra uma compra local com nota e dá entrada no estoque da filial.
-- p_compra: {fornecedor, fornecedor_cnpj, numero_nota, data_compra, nota_path, nota_tipo, observacao}
-- p_itens:  [{produto_id, quantidade, custo_unitario}]  (produto existente)
--        ou [{novo: {nome, categoria_id, marca, volume_ml, teor_alcoolico, embalagem, vende_gelada, preco, ean}, quantidade, custo_unitario}]
create or replace function registrar_compra(p_loja uuid, p_compra jsonb, p_itens jsonb)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_loja   lojas%rowtype;
  v_id     uuid;
  v_num    bigint;
  v_item   jsonb;
  v_novo   jsonb;
  v_prod   uuid;
  v_qtd    int;
  v_custo  numeric(10,2);
  v_total  numeric(12,2) := 0;
  v_saldo  int;
  v_slug   text;
  v_sku    text;
begin
  select * into v_loja from lojas where id = p_loja and ativo;
  if not found or not pode_na_loja(p_loja, '{dono,admin_matriz,admin_filial,gerente,estoquista}') then
    raise exception 'Sem permissão nesta loja';
  end if;
  if coalesce(p_compra->>'nota_path', '') = '' then raise exception 'Anexe a nota fiscal da compra'; end if;
  if (p_compra->>'nota_path') not like v_loja.tenant_id || '/' || p_loja || '/%' then raise exception 'Arquivo da nota inválido'; end if;
  if jsonb_typeof(p_itens) <> 'array' or jsonb_array_length(p_itens) = 0 then raise exception 'Compra sem itens'; end if;

  insert into compras (tenant_id, loja_id, fornecedor, fornecedor_cnpj, numero_nota, data_compra, valor_total, nota_path, nota_tipo, observacao, registrado_por)
  values (v_loja.tenant_id, p_loja, trim(p_compra->>'fornecedor'), nullif(p_compra->>'fornecedor_cnpj', ''), nullif(p_compra->>'numero_nota', ''),
          coalesce((p_compra->>'data_compra')::date, current_date), 0, p_compra->>'nota_path', p_compra->>'nota_tipo',
          left(nullif(p_compra->>'observacao', ''), 500), auth.uid())
  returning id, numero into v_id, v_num;

  for v_item in select * from jsonb_array_elements(p_itens) loop
    v_qtd := (v_item->>'quantidade')::int;
    v_custo := (v_item->>'custo_unitario')::numeric;
    if v_qtd is null or v_qtd <= 0 or v_qtd > 100000 then raise exception 'Quantidade inválida'; end if;
    if v_custo is null or v_custo < 0 then raise exception 'Custo inválido'; end if;

    if v_item ? 'novo' then
      v_novo := v_item->'novo';
      if coalesce(length(trim(v_novo->>'nome')), 0) < 3 then raise exception 'Nome do produto novo obrigatório'; end if;
      if (v_novo->>'preco')::numeric is null or (v_novo->>'preco')::numeric <= 0 then raise exception 'Preço de venda do produto novo obrigatório'; end if;
      v_slug := trim(both '-' from regexp_replace(lower(unaccent_simples(v_novo->>'nome')), '[^a-z0-9]+', '-', 'g')) || '-' || v_loja.slug;
      v_sku := 'LOC-' || upper(left(v_loja.slug, 3)) || '-' || lpad((select count(*) + 1 from produtos where loja_exclusiva_id = p_loja)::text, 3, '0');
      insert into produtos (tenant_id, categoria_id, nome, slug, sku, marca, ean, volume_ml, teor_alcoolico, embalagem, vende_gelada,
                            preco, custo, loja_exclusiva_id, criado_por)
      values (v_loja.tenant_id, (v_novo->>'categoria_id')::uuid, trim(v_novo->>'nome'), v_slug, v_sku, nullif(v_novo->>'marca', ''),
              nullif(v_novo->>'ean', ''), nullif(v_novo->>'volume_ml', '')::int, nullif(v_novo->>'teor_alcoolico', '')::numeric,
              nullif(v_novo->>'embalagem', ''), coalesce((v_novo->>'vende_gelada')::boolean, false),
              (v_novo->>'preco')::numeric, v_custo, p_loja, auth.uid())
      returning id into v_prod;
    else
      select id into v_prod from produtos
       where id = (v_item->>'produto_id')::uuid and tenant_id = v_loja.tenant_id
         and (loja_exclusiva_id is null or loja_exclusiva_id = p_loja);
      if v_prod is null then raise exception 'Produto inválido'; end if;
    end if;

    insert into itens_compra (compra_id, produto_id, quantidade, custo_unitario, produto_novo)
    values (v_id, v_prod, v_qtd, v_custo, v_item ? 'novo');

    insert into estoque (tenant_id, loja_id, produto_id, quantidade)
    values (v_loja.tenant_id, p_loja, v_prod, v_qtd)
    on conflict (loja_id, produto_id) do update set quantidade = estoque.quantidade + excluded.quantidade
    returning quantidade into v_saldo;
    insert into movimentacoes_estoque (tenant_id, loja_id, produto_id, tipo, quantidade, saldo_apos, usuario_id, observacao, compra_id)
    values (v_loja.tenant_id, p_loja, v_prod, 'entrada', v_qtd, v_saldo, auth.uid(), 'Compra local #' || v_num || ' — ' || trim(p_compra->>'fornecedor'), v_id);

    v_total := v_total + v_qtd * v_custo;
  end loop;

  update compras set valor_total = v_total where id = v_id;
  return v_id;
end; $$;

-- remove acentos sem depender da extensão unaccent
create or replace function unaccent_simples(t text) returns text language sql immutable as $$
  select translate(coalesce(t, ''), 'áàâãäéèêëíìîïóòôõöúùûüçñÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇÑ', 'aaaaaeeeeiiiiooooouuuucnAAAAAEEEEIIIIOOOOOUUUUCN');
$$;

revoke all on function registrar_compra from public;
grant execute on function registrar_compra to authenticated;

-- ---------------------------------------------------------------------
-- Storage: notas fiscais (bucket privado). Filial grava na pasta dela; matriz lê tudo.
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('notas-fiscais', 'notas-fiscais', false, 8388608, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do nothing;

create policy notas_enviar on storage.objects for insert to authenticated with check (
  bucket_id = 'notas-fiscais'
  and pode_na_loja(((storage.foldername(name))[2])::uuid, '{dono,admin_matriz,admin_filial,gerente,estoquista}')
);
create policy notas_ler on storage.objects for select to authenticated using (
  bucket_id = 'notas-fiscais'
  and (pode_na_loja(((storage.foldername(name))[2])::uuid) or eh_matriz(((storage.foldername(name))[1])::uuid))
);

-- ---------------------------------------------------------------------
-- Transparência: tudo que mexe em estoque, por filial, num lugar só
-- ---------------------------------------------------------------------
create or replace view atividade_rede with (security_invoker = true) as
select m.id, m.tenant_id, m.loja_id, l.nome as loja, m.created_at, m.tipo::text as tipo, m.produto_id, p.nome as produto,
       m.quantidade, m.saldo_apos, m.observacao, m.compra_id, m.pedido_id, m.usuario_id
  from movimentacoes_estoque m
  join lojas l on l.id = m.loja_id
  join produtos p on p.id = m.produto_id
 where m.tipo <> 'venda';

alter publication supabase_realtime add table compras;
