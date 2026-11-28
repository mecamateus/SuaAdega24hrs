-- Matriz inclui no catálogo de todas as filiais um produto cadastrado por uma filial (compra local).
-- O produto passa a aparecer na loja online de todas; o estoque de cada filial começa zerado
-- (abastece pela reposição da matriz ou por compra local).
create or replace function incluir_produto_na_rede(p_produto uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_p produtos%rowtype;
begin
  select * into v_p from produtos where id = p_produto for update;
  if not found or not eh_matriz(v_p.tenant_id) then raise exception 'Sem permissão'; end if;
  if v_p.loja_exclusiva_id is null then return; end if;
  update produtos set loja_exclusiva_id = null, updated_at = now() where id = p_produto;
  insert into estoque (tenant_id, loja_id, produto_id, quantidade, minimo)
  select v_p.tenant_id, l.id, p_produto, 0, 0 from lojas l where l.tenant_id = v_p.tenant_id
  on conflict (loja_id, produto_id) do nothing;
end; $$;
revoke all on function incluir_produto_na_rede from public;
grant execute on function incluir_produto_na_rede to authenticated;
