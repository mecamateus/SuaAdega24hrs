# SuaAdega24hrs

**Sistema de vendas e gestão para adegas e distribuidoras de bebidas que funcionam 24 horas.** Um só estoque para o site, o app, o caixa (PDV) e o totem de autoatendimento, com pedidos chegando em tempo real e entregadores próprios.

> Responsável pelo produto e pelo desenvolvimento: **Mateus Garcia Afonso** ([@mecamateus](https://github.com/mecamateus))

**Demonstração ao vivo**
- Web: https://suaadega24hrs-web.vercel.app
- App do cliente — só a loja online (no computador abre numa moldura de celular): https://suaadega24hrs-app.vercel.app
- Loja de cada filial: `/f/savassi`, `/f/pampulha`, `/f/centro`
- Área da empresa: `/login` → admin da matriz (`/matriz`) ou admin de filial (`/admin`)

Matriz, filiais, reposição de estoque e pagamento online: [docs/06-matriz-filiais-pagamentos.md](docs/06-matriz-filiais-pagamentos.md)

Deploy próprio com Docker (`docker compose up -d --build`): [docs/04-deploy.md](docs/04-deploy.md#docker-empresa-que-hospeda-por-conta-própria)

| Área | Rota | Quem usa |
|---|---|---|
| Loja on-line (web + app instalável) | `/` | Cliente final |
| Painel da adega | `/admin` | Dono, gerente, estoquista |
| Caixa / PDV | `/pdv` | Vendedor no balcão |
| Totem de autoatendimento | `/pdv?modo=totem` | Cliente na loja (tablet/totem) |
| App do entregador | `/entregador` | Entregador próprio da adega |

## Stack

- **Next.js 16** (App Router, Server Actions, TypeScript, Tailwind CSS 4)
- **Supabase**: Postgres, autenticação, Storage para as fotos e Realtime para estoque e pedidos ao vivo
- **PWA**: a mesma base serve web e mobile e pode ser instalada no celular e no tablet do totem
- **Vercel**: hospedagem de tudo, com um deploy por adega nesta fase

## Rodando localmente

```bash
npm install
npm run dev          # http://localhost:3000
```

Sem variáveis de ambiente o app sobe em **modo demonstração**, com o catálogo de `supabase/catalogo-demo.json`, todas as telas abertas e nenhum pedido gravado. Para usar dados reais, siga [docs/04-deploy.md](docs/04-deploy.md).

## Estrutura

```
src/app/(loja)/        loja on-line: vitrine, produto, carrinho/checkout, confirmação
src/app/admin/         painel: visão geral, pedidos ao vivo, estoque
src/app/pdv/           caixa e totem (mesma tela, dois modos)
src/app/entregador/    disponibilidade e entregas
src/app/actions/       Server Actions (pedidos, gestão, entregas)
src/lib/               catálogo, carrinho, auth, clientes Supabase
supabase/migrations/   schema, RLS e regras de negócio em SQL
supabase/seed.sql      gerado de catalogo-demo.json (npm run seed:gerar)
docs/                  documentação do produto
docs/origem/           documentação original do projeto acadêmico (Etapa 1)
```

## Documentação

1. [Visão do produto](docs/01-visao-do-produto.md): o que mudou em relação ao projeto original
2. [Arquitetura](docs/02-arquitetura.md): modelo de dados, segurança e fluxos
3. [Roadmap](docs/03-roadmap.md): o que falta para o primeiro cliente real
4. [Deploy](docs/04-deploy.md): Supabase + Vercel passo a passo

## Origem

O projeto parte da especificação **SuaAdega**, desenvolvida na disciplina de Projeto (Eixo 4, ADS, PUC Minas). Os documentos originais estão preservados em [`docs/origem/`](docs/origem). Esta versão é uma reescrita independente, focada em virar produto em uso por uma adega real.
