# Deploy: Supabase + Vercel

## 1. Supabase
1. Crie um projeto em <https://supabase.com> (região **South America (São Paulo)**).
2. **SQL Editor** → cole e rode `supabase/migrations/20261128000001_schema_inicial.sql`.
3. Rode `supabase/seed.sql` para criar a loja modelo com o catálogo de exemplo.
   - Para outra adega: edite `supabase/catalogo-demo.json`, rode `npm run seed:gerar` e execute o novo `seed.sql`.
4. **Storage** → crie o bucket público `produtos` (fotos).
5. **Authentication → Users → Add user**: crie o seu usuário (e-mail + senha) e vincule como dono:
   ```sql
   insert into membros (user_id, tenant_id, papel, nome, desconto_max_pct)
   select '<UUID-do-usuário>', id, 'dono', 'Mateus', 100 from tenants where slug = 'loja-modelo';
   ```
6. Entregador (opcional): crie o usuário e vincule:
   ```sql
   insert into membros (user_id, tenant_id, papel, nome) select '<UUID>', id, 'entregador', 'Wellington' from tenants where slug = 'loja-modelo';
   insert into entregadores (tenant_id, user_id, nome, telefone, veiculo, carga_max_kg)
   select id, '<UUID>', 'Wellington', '31999990000', 'moto', 30 from tenants where slug = 'loja-modelo';
   ```

## 2. Vercel
1. **Add New → Project** → importe `mecamateus/SuaAdega24hrs`.
2. Em **Environment Variables**, cadastre as três variáveis de `.env.example`.
3. Faça o deploy. Cada push na `main` publica sozinho, e cada PR ganha uma URL de preview.

## 3. Instalar como app
- **Android/Chrome:** abra o site → menu ⋮ → "Instalar app".
- **iPhone/Safari:** Compartilhar → "Adicionar à Tela de Início".
- **Totem/tablet do caixa:** instale e abra `/pdv?modo=totem` (ou `/pdv`). No Android, use o modo quiosque ("Fixar app") para o cliente não sair da tela.
