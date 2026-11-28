-- =====================================================================
-- SuaAdega24hrs — catálogo da rede (matriz) e equipe por filial
-- =====================================================================

-- E-mail do funcionário à vista no painel (o login continua no auth.users)
alter table membros add column email text;
update membros m set email = u.email from auth.users u where u.id = m.user_id and m.email is null;

-- Catálogo: só a matriz cria e edita produtos da rede (a filial cria os locais pela compra com nota)
drop policy if exists produtos_gestao on produtos;
create policy produtos_gestao on produtos for all using (eh_matriz(tenant_id)) with check (eh_matriz(tenant_id));

-- Produto novo da rede já nasce com linha de estoque (zerada) em todas as lojas
create or replace function produto_em_todas_as_lojas() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.loja_exclusiva_id is null then
    insert into estoque (tenant_id, loja_id, produto_id, quantidade, minimo)
    select new.tenant_id, l.id, new.id, 0, 0 from lojas l where l.tenant_id = new.tenant_id
    on conflict (loja_id, produto_id) do nothing;
  end if;
  return new;
end; $$;
create trigger produtos_estoque_inicial after insert on produtos for each row execute function produto_em_todas_as_lojas();

-- Fotos dos produtos: bucket público (vitrine); só a matriz envia
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('produtos', 'produtos', true, 3145728, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;
create policy fotos_produtos_matriz on storage.objects for insert to authenticated with check (
  bucket_id = 'produtos' and eh_matriz(((storage.foldername(name))[1])::uuid)
);
create policy fotos_produtos_matriz_upd on storage.objects for update to authenticated using (
  bucket_id = 'produtos' and eh_matriz(((storage.foldername(name))[1])::uuid)
);
