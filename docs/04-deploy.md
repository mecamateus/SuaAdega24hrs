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

## Docker (empresa que hospeda por conta própria)

O repositório tem `Dockerfile` (Next.js em modo *standalone*, usuário sem privilégio, healthcheck) e `docker-compose.yml`
com os dois serviços:

| Serviço | Porta | O que é |
|---|---|---|
| `web` | 3000 | site da empresa: loja online + painel da filial + painel da matriz + caixa |
| `app` | 3001 | aplicativo do cliente: **só a loja online** (áreas da empresa redirecionam para a loja) |

```bash
cp .env.example .env        # dados do Supabase (nuvem ou auto-hospedado) e do gateway
docker compose up -d --build
```

- `NEXT_PUBLIC_*` entram no JavaScript do navegador no build → são `build-args` (o compose já repassa do `.env`).
- `SUPABASE_SERVICE_ROLE_KEY`, `PAGAMENTO_GATEWAY` e `PAGAMENTO_WEBHOOK_SECRET` ficam só em tempo de execução.
- Banco: rodar as migrations de `supabase/migrations` no Supabase (`supabase db push`) e, se quiser os dados de exemplo, `supabase/seed.sql`.
- HTTPS: colocar um proxy (Caddy, Traefik ou Nginx) na frente, um domínio para cada serviço.
- O Vercel continua funcionando igual: a opção *standalone* só liga com `BUILD_STANDALONE=1`, que o Dockerfile define.

## Variantes

`NEXT_PUBLIC_VARIANTE=web` (padrão) tem tudo. `NEXT_PUBLIC_VARIANTE=app` é o aplicativo do cliente: só loja, carrinho,
pagamento e acompanhamento do pedido. O futuro aplicativo dos administradores vai consumir as mesmas funções do banco
(`registrar_compra`, `solicitar_estoque`, `movimentar_estoque`…), que já validam permissão por filial.
