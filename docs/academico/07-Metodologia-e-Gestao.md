# Metodologia e Gestão

## Processo

Desenvolvimento **iterativo e incremental**: cada pedido de funcionalidade vira uma entrega pequena, testada e publicada no ambiente de demonstração, com validação do responsável pelo produto antes da próxima. As entregas seguiram esta ordem:

1. Base do produto: loja, catálogo, carrinho, PDV e totem, PWA
2. Estrutura de matriz e filiais, pagamentos e WhatsApp
3. Compras locais com nota fiscal e transparência para a matriz
4. Promoções por lote, catálogo e equipe, alertas
5. Identidade visual, fotos do catálogo e página de apresentação
6. Testes automatizados (banco, API, front), CI, relatórios e documentação

## Versionamento (Git)

| Tipo de mudança | Fluxo |
|---|---|
| Ajuste pequeno (texto, estilo, correção pontual) | Commit direto na `main` → deploy automático |
| Mudança grande | Branch própria → push → **preview do Vercel** → revisão → merge na `main` |

- Commits pequenos e descritivos em português ("Busca: apagar o texto volta para a vitrine").
- Ponto estável marcado na branch `v1.0-demo`.
- O banco evolui **só por migrações numeradas**: nada é alterado à mão sem virar arquivo em `supabase/migrations`.

## Integração contínua

GitHub Actions ([`ci.yml`](../../.github/workflows/ci.yml)) em todo push na `main` e em todo pull request:

| Job | Passos |
|---|---|
| Qualidade | `npm ci` → `next typegen` + `tsc` → ESLint → `next build` |
| Banco | Postgres 16 como serviço → `npm run test:db` |
| API | `npm run test:api` contra o Supabase (quando as variáveis estão configuradas) |
| Front | Playwright + Chromium → build → `npm run test:e2e` (traces salvos se falhar) |

## Ferramentas

| Finalidade | Ferramenta |
|---|---|
| Código e revisão | GitHub (repositório público) |
| Hospedagem | Vercel (projetos `suaadega24hrs-web` e `suaadega24hrs-app`) |
| Banco e serviços | Supabase (região São Paulo) |
| Testes | node:test, Playwright, especificação OpenAPI + Swagger UI |
| Imagens do catálogo | Geração por IA + recorte de fundo (`scripts/remover-fundo.py`, rembg) + conversão para WebP |
| Assistente de desenvolvimento | Claude (Anthropic), com o responsável pelo produto validando cada entrega |

## Ambientes

| Ambiente | Endereço | Dados |
|---|---|---|
| Local sem banco | `npm run dev` | Estoque em memória (modo demonstração) |
| Local com banco | `.env.local` com chaves do Supabase | Banco do Supabase |
| Preview | `suaadega24hrs-web-git-<branch>-up-rp.vercel.app` | Banco de demonstração |
| Demonstração | `suaadega24hrs-web.vercel.app` e `suaadega24hrs-app.vercel.app` | Banco de demonstração, recriável pelo painel da matriz |
