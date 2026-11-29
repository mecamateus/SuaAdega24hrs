# Runbook

## Subir localmente

```bash
npm ci
npm run dev                 # sem .env.local: modo demonstração (estoque em memória)
# com banco: copie .env.example para .env.local e preencha as chaves do Supabase
```

## Publicar

| O quê | Como |
|---|---|
| Ajuste pequeno | Push na `main` → Vercel publica web e app em ~1 min |
| Mudança grande | Branch → push → abrir o preview `suaadega24hrs-web-git-<branch>-up-rp.vercel.app` → merge na `main` |
| Migração de banco | Novo arquivo `supabase/migrations/AAAAMMDDHHMMSS_nome.sql` → `npm run test:db` → aplicar no SQL Editor do Supabase **antes** do deploy que depende dela |
| Docker | `docker compose up -d --build` (web :3000, app :3001), com as mesmas variáveis do Vercel |

## Variáveis de ambiente

| Variável | Onde | Observação |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | web, app | URL do projeto |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | web, app | Chave pública (vai para o navegador) |
| `SUPABASE_SECRET_KEY` | web | **Só servidor.** Nunca em variável `NEXT_PUBLIC_` |
| `NEXT_PUBLIC_VARIANTE` | app | `app` = só a loja |
| `DEMO_APRESENTACAO` | web | `1` = login por perfil (**nunca em produção**) |
| `RESEND_API_KEY` | web | Envio do formulário de contato da página comercial. Sem ela, o formulário abre o e-mail do visitante |
| `CONTATO_EMAIL` | web | Destino dos contatos (padrão: contato.mateusafonso@gmail.com) |

## Rotinas agendadas (pg_cron)

| Job | Quando | Função |
|---|---|---|
| `expirar-pagamentos` | a cada 5 min | `expirar_pagamentos()`: Pix vencido volta ao estoque |
| `encerrar-promocoes` | a cada 10 min | `encerrar_promocoes_vencidas()` |

## Diagnóstico rápido

| Sintoma | Verificar |
|---|---|
| Site lento ou erro de conexão logo após um período parado | Projeto Supabase pausado (plano gratuito): abrir o painel do Supabase e retomar |
| "Empresa não encontrada" ao vender | Chave secreta com espaço ou quebra de linha no Vercel; slug do tenant |
| Logo ou imagem antiga depois do deploy | Cache de CDN: renomear o arquivo (ex.: `logo-24h.svg`) |
| Teste de API falhando com 401 | Chave publicável errada ou expirada |
| Estoque estranho na demonstração | Painel da matriz → "Recriar dados de exemplo" |

## Recuperação

- **Deploy ruim:** no Vercel, *Deployments* → deploy anterior → *Promote to Production*. Ou `git revert <commit>` e push.
- **Ponto estável conhecido:** branch `v1.0-demo`.
- **Banco:** recriar do zero aplicando as migrações em ordem e o `seed.sql`. Dados de demonstração via `demo_reiniciar()`.
