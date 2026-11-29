-- =====================================================================
-- SuaAdega24hrs — dados de APRESENTAÇÃO (só para o ambiente de demonstração)
-- Rodar depois das migrations e do seed.sql. NÃO usar em produção de cliente.
--
--   select demo_reiniciar();   -- volta o estoque ao inicial e recria 7 dias de atividade relativa a agora
--
-- O painel da matriz chama esta função pelo botão "Recriar dados de exemplo" (somente com DEMO_APRESENTACAO=1).
-- =====================================================================

create table if not exists demo_estoque_inicial as select loja_id, produto_id, quantidade, minimo from estoque;
alter table demo_estoque_inicial enable row level security;   -- sem políticas: só a service role enxerga
create table if not exists demo_promocoes_modelo as
  select produto_id, loja_id, preco, quantidade, vendidas,
         case when fim is null then null else greatest(1, ceil(extract(epoch from fim - now()) / 86400))::int end as dias
    from promocoes where encerrada_em is null;
alter table demo_promocoes_modelo enable row level security;

create or replace function demo_reiniciar() returns text language plpgsql security definer set search_path = public as $$
declare
  v_tenant uuid;
  v_matriz uuid;
  v_loja   record;
  v_d      int;
  v_k      int;
  v_n      int;
  v_ped    uuid;
  v_quando timestamptz;
  v_sub    numeric;
  v_ent    boolean;
  v_status status_pedido;
  v_prod   record;
  v_sol    uuid;
  v_comp   uuid;
  v_novo   uuid;
  v_cat    uuid;
  v_nomes  text[] := array['Ana','Bruno','Carla','Diego','Elisa','Felipe','Gabi','Henrique','Isabela','João','Larissa','Marcos'];
  v_formas forma_pagamento[] := array['pix','pix','pix','credito','credito','nupay']::forma_pagamento[];
begin
  select id into v_tenant from tenants where slug = 'loja-modelo';
  select id into v_matriz from lojas where tenant_id = v_tenant and tipo = 'matriz';
  perform setseed(0.42);

  -- limpa a atividade anterior
  delete from movimentacoes_estoque where tenant_id = v_tenant;
  delete from itens_pedido where pedido_id in (select id from pedidos where tenant_id = v_tenant);
  delete from pedidos where tenant_id = v_tenant;
  delete from solicitacoes_estoque where tenant_id = v_tenant;
  delete from compras where tenant_id = v_tenant;
  delete from promocoes where tenant_id = v_tenant;
  insert into promocoes (tenant_id, produto_id, loja_id, preco, quantidade, vendidas, inicio, fim)
  select v_tenant, produto_id, loja_id, preco, quantidade, vendidas, now() - interval '1 day',
         case when dias is null then null else now() + dias * interval '1 day' end
    from demo_promocoes_modelo;
  delete from estoque where produto_id in (select id from produtos where tenant_id = v_tenant and (loja_exclusiva_id is not null or sku like 'LOC-%'));
  delete from produtos where tenant_id = v_tenant and (loja_exclusiva_id is not null or sku like 'LOC-%');
  update estoque e set quantidade = i.quantidade, minimo = i.minimo from demo_estoque_inicial i where i.loja_id = e.loja_id and i.produto_id = e.produto_id;
  delete from lojas where tenant_id = v_tenant and tipo = 'filial' and slug not in ('savassi', 'pampulha', 'centro');
  update lojas set ativo = true where tenant_id = v_tenant;

  -- pedidos dos últimos 7 dias (pagos e entregues; os 3 mais recentes de hoje ainda na fila)
  for v_loja in select * from lojas where tenant_id = v_tenant and tipo = 'filial' order by slug loop
    for v_d in reverse 6..0 loop
      v_n := 3 + floor(random() * case when v_loja.slug = 'savassi' then 9 else 6 end)::int;
      for v_k in 1..v_n loop
        v_quando := case when v_d = 0 then now() - (random() * extract(hour from now() at time zone 'America/Sao_Paulo') * interval '1 hour')
                         else date_trunc('day', now() - v_d * interval '1 day') + random() * interval '23 hours' end;
        v_ent := random() > 0.35;
        v_status := case when v_d = 0 and v_k > v_n - 3 then (array['confirmado','em_preparo','pronto']::status_pedido[])[v_k - v_n + 3]
                         else 'entregue' end;  -- demonstração: todo pedido concluído com sucesso
        insert into pedidos (tenant_id, loja_id, canal, status, cliente_nome, cliente_telefone, tipo_entrega, endereco_entrega,
                             forma_pagamento, subtotal, total, taxa_entrega, status_pagamento, pago_em, created_at)
        values (v_tenant, v_loja.id, (array['site','site','app']::canal_venda[])[1 + floor(random() * 3)::int], v_status,
                v_nomes[1 + floor(random() * 12)::int], '31 9' || (10000000 + floor(random() * 89999999))::text,
                case when v_ent then 'entrega'::tipo_entrega else 'retirada' end,
                case when v_ent then jsonb_build_object('logradouro', 'Rua Exemplo', 'numero', (10 + floor(random() * 900))::text, 'bairro', v_loja.endereco->>'bairro') end,
                v_formas[1 + floor(random() * 6)::int], 0, 0, case when v_ent then coalesce(v_loja.taxa_entrega, 7.9) else 0 end,
                case when v_status = 'cancelado' then 'expirado'::status_pagamento else 'pago' end,
                case when v_status <> 'cancelado' then v_quando end, v_quando)
        returning id into v_ped;
        insert into itens_pedido (pedido_id, produto_id, nome, preco_unitario, quantidade, gelada)
        select v_ped, p.id, p.nome, coalesce(p.preco_promocional, p.preco), 1 + floor(random() * 4)::int, p.vende_gelada and random() > 0.4
          from (select * from produtos where tenant_id = v_tenant and loja_exclusiva_id is null order by random() limit 1 + floor(random() * 3)::int) p;
        select sum(preco_unitario * quantidade) into v_sub from itens_pedido where pedido_id = v_ped;
        update pedidos set subtotal = v_sub, total = v_sub + taxa_entrega, updated_at = v_quando where id = v_ped;
      end loop;
    end loop;
  end loop;

  -- reposições: recebida (Centro), em trânsito (Pampulha), pendente (Savassi)
  for v_loja in select l.*, x.status, x.horas, x.obs from lojas l
                  join (values ('centro', 'recebida', 50, 'Reposição semanal'), ('pampulha', 'enviada', 5, 'Fim de semana com jogo no Mineirão'),
                               ('savassi', 'pendente', 1, 'Acabando antes da sexta')) as x(slug, status, horas, obs) on x.slug = l.slug
                 where l.tenant_id = v_tenant loop
    insert into solicitacoes_estoque (tenant_id, loja_id, origem_id, status, observacao, created_at, enviada_em, recebida_em)
    values (v_tenant, v_loja.id, v_matriz, v_loja.status::status_solicitacao, v_loja.obs, now() - v_loja.horas * interval '1 hour',
            case when v_loja.status <> 'pendente' then now() - (v_loja.horas - 1) * interval '1 hour' end,
            case when v_loja.status = 'recebida' then now() - (v_loja.horas - 3) * interval '1 hour' end)
    returning id into v_sol;
    insert into itens_solicitacao (solicitacao_id, produto_id, quantidade, enviada)
    select v_sol, e.produto_id, greatest(6, e.minimo * 2 - e.quantidade), case when v_loja.status <> 'pendente' then greatest(6, e.minimo * 2 - e.quantidade) end
      from estoque e join produtos p on p.id = e.produto_id
     where e.loja_id = v_loja.id and e.quantidade <= e.minimo
     order by p.nome limit case v_loja.slug when 'savassi' then 4 when 'pampulha' then 2 else 3 end;
  end loop;

  -- compras locais com nota (arquivo de exemplo enviado ao Storage pelo app: <tenant>/<loja>/exemplo-cupom.png)
  for v_loja in select * from lojas where tenant_id = v_tenant and tipo = 'filial' loop
    insert into compras (tenant_id, loja_id, fornecedor, numero_nota, data_compra, valor_total, nota_path, nota_tipo, created_at)
    values (v_tenant, v_loja.id,
            case v_loja.slug when 'pampulha' then 'Atacadão Pampulha' when 'savassi' then 'Cervejaria Verace (venda direta)' else 'Supermercado BH' end,
            case v_loja.slug when 'pampulha' then '000.482.117' when 'savassi' then '8841' else 'CF-e 35261' end,
            current_date, 0, v_tenant || '/' || v_loja.id || '/exemplo-cupom.png', 'image/png',
            now() - case v_loja.slug when 'pampulha' then interval '30 hours' when 'savassi' then interval '20 hours' else interval '6 hours' end)
    returning id into v_comp;

    if v_loja.slug in ('savassi', 'centro') then
      select id into v_cat from categorias where tenant_id = v_tenant and slug = case v_loja.slug when 'savassi' then 'cervejas' else 'snacks-chocolates' end;
      insert into produtos (tenant_id, categoria_id, nome, slug, sku, marca, volume_ml, teor_alcoolico, embalagem, vende_gelada, preco, custo, loja_exclusiva_id)
      values (v_tenant, v_cat,
              case v_loja.slug when 'savassi' then 'Cerveja Artesanal Verace IPA 500ml' else 'Amendoim Japonês Dori 150g' end,
              case v_loja.slug when 'savassi' then 'cerveja-artesanal-verace-ipa-500ml-savassi' else 'amendoim-japones-dori-150g-centro' end,
              'LOC-' || upper(left(v_loja.slug, 3)) || '-001',
              case v_loja.slug when 'savassi' then 'Verace' else 'Dori' end,
              case v_loja.slug when 'savassi' then 500 end, case v_loja.slug when 'savassi' then 6.5 end,
              case v_loja.slug when 'savassi' then 'garrafa' else 'pacote' end, v_loja.slug = 'savassi',
              case v_loja.slug when 'savassi' then 26.9 else 8.9 end, case v_loja.slug when 'savassi' then 15 else 4.4 end, v_loja.id)
      returning id into v_novo;
      insert into estoque (tenant_id, loja_id, produto_id, quantidade, minimo)
      select v_tenant, l.id, v_novo, case when l.id = v_loja.id then (case v_loja.slug when 'savassi' then 12 else 20 end) else 0 end,
             case when l.id = v_loja.id then 4 else 0 end
        from lojas l where l.tenant_id = v_tenant;
      insert into itens_compra values (v_comp, v_novo, case v_loja.slug when 'savassi' then 12 else 20 end, case v_loja.slug when 'savassi' then 15 else 4.4 end, true);
    end if;
    if v_loja.slug in ('pampulha', 'centro') then
      for v_prod in select id from produtos where tenant_id = v_tenant and loja_exclusiva_id is null
                     and nome like any (case v_loja.slug when 'pampulha' then array['Heineken Long Neck%', 'Gelo%'] else array['Coca-Cola Lata%'] end) limit 2 loop
        insert into itens_compra values (v_comp, v_prod.id, case v_loja.slug when 'pampulha' then 24 else 36 end, case v_loja.slug when 'pampulha' then 5.2 else 3.1 end, false);
        update estoque set quantidade = quantidade + case v_loja.slug when 'pampulha' then 24 else 36 end where loja_id = v_loja.id and produto_id = v_prod.id;
      end loop;
    end if;
    update compras set valor_total = (select coalesce(sum(quantidade * custo_unitario), 0) from itens_compra where compra_id = v_comp) where id = v_comp;
    insert into movimentacoes_estoque (tenant_id, loja_id, produto_id, tipo, quantidade, saldo_apos, observacao, compra_id, created_at)
    select v_tenant, v_loja.id, i.produto_id, 'entrada', i.quantidade, e.quantidade,
           'Compra local — ' || (select fornecedor from compras where id = v_comp), v_comp, (select created_at from compras where id = v_comp)
      from itens_compra i join estoque e on e.produto_id = i.produto_id and e.loja_id = v_loja.id where i.compra_id = v_comp;
  end loop;

  -- perdas
  insert into movimentacoes_estoque (tenant_id, loja_id, produto_id, tipo, quantidade, saldo_apos, observacao, created_at)
  select v_tenant, l.id, p.id, 'perda', -2, e.quantidade - 2, 'Garrafas quebradas na descarga', now() - interval '9 hours'
    from lojas l join produtos p on p.tenant_id = l.tenant_id and p.nome like 'Heineken Long Neck%'
    join estoque e on e.loja_id = l.id and e.produto_id = p.id where l.slug = 'savassi' and l.tenant_id = v_tenant limit 1;
  update estoque e set quantidade = greatest(0, quantidade - 2)
    from lojas l, produtos p where l.slug = 'savassi' and l.tenant_id = v_tenant and e.loja_id = l.id and p.id = e.produto_id and p.nome like 'Heineken Long Neck%';

  return 'Dados de apresentação recriados';
end; $$;

revoke all on function demo_reiniciar from public, anon, authenticated;
grant execute on function demo_reiniciar to service_role;

select demo_reiniciar();
