# Arquitetura da Solução

## Visão geral

Monólito modular em **Next.js 16** (App Router) sobre **Supabase** (PostgreSQL gerenciado com autenticação, Storage, Realtime e pg_cron). As regras críticas de negócio ficam **dentro do banco**, em funções SQL transacionais protegidas por Row Level Security. O servidor Next.js não guarda estado, então escala horizontalmente no Vercel ou em quantos containers a empresa quiser.

A especificação acadêmica original previa 10 microsserviços, mensageria e bancos NoSQL (ver [`docs/origem/04`](../origem/04-Arquitetura-Distribuida.md)). Para o volume de uma rede de adegas, algumas centenas de pedidos por dia por loja, essa arquitetura traria custo e complexidade sem ganho. A troca está registrada na [ADR-0001](../mercado/adr/0001-monolito-modular-com-regras-no-banco.md).

## C4 — Nível 1: contexto

```mermaid
flowchart TB
  cliente["👤 Cliente<br/>compra pelo site ou app"]
  equipe["👥 Equipe da filial<br/>pedidos, caixa, estoque"]
  matriz["🏢 Matriz<br/>visão da rede, catálogo"]
  sistema["🍺 SuaAdega24hrs<br/>vendas e gestão da rede"]
  whatsapp["WhatsApp da filial"]
  pagamento["Gateway de pagamento<br/>(simulado na demonstração)"]

  cliente --> sistema
  equipe --> sistema
  matriz --> sistema
  sistema -- "link com o pedido" --> whatsapp
  sistema -- "Pix / cartão / NuPay" --> pagamento
```

## C4 — Nível 2: containers

```mermaid
flowchart LR
  subgraph Navegador
    web["Site (web)<br/>loja + painéis"]
    app["App do cliente (PWA)<br/>só a loja"]
    pdv["PDV / Totem"]
  end
  subgraph "Vercel ou Docker"
    next["Next.js 16<br/>React Server Components<br/>Server Actions · proxy.ts"]
  end
  subgraph Supabase
    pg[("PostgreSQL 16<br/>RLS + funções SQL")]
    auth["Auth"]
    storage["Storage<br/>fotos · notas fiscais"]
    rt["Realtime"]
    cron["pg_cron"]
  end
  web & app & pdv -- HTTPS --> next
  next -- "supabase-js (sessão do usuário)" --> pg
  next -- "service role (só servidor)" --> pg
  next --> auth & storage
  web -. "assinatura ao vivo" .-> rt
  cron -- "expirar Pix · encerrar promoções" --> pg
```

## Tecnologias

| Camada | Tecnologia | Por quê |
|---|---|---|
| Interface | React 19, Tailwind CSS 4, lucide-react | Componentes de servidor e cliente, design system próprio em vidro fosco |
| Aplicação | Next.js 16 (App Router, Server Actions, `proxy.ts`) | Renderização no servidor e mutações sem API intermediária |
| Linguagem | TypeScript (rotas tipadas por `next typegen`) | Erros pegos em tempo de compilação |
| Banco | PostgreSQL 16 (Supabase) | Transações ACID, RLS, funções, views e cron no mesmo lugar |
| Autenticação | Supabase Auth (link mágico; perfil sem senha no modo apresentação) | Sessão em cookie, renovada no `proxy.ts` |
| Arquivos | Supabase Storage | Bucket público para fotos e privado para notas fiscais (URL assinada) |
| Tempo real | Supabase Realtime | Pedidos, estoque, compras e reposições ao vivo |
| Mobile | PWA | O mesmo código, instalável no celular e no tablet do totem |
| Hospedagem | Vercel (dois projetos: web e app) | Deploy por push, preview por branch, CDN |
| Contêiner | Docker (Next standalone) + docker-compose | Hospedagem na infraestrutura da própria empresa |
| Testes | node:test + Postgres, Playwright, OpenAPI | Banco, API e front verificados automaticamente |
| CI | GitHub Actions | Lint, tipos, build e testes em todo push e pull request |

## Duas variantes do mesmo código

`NEXT_PUBLIC_VARIANTE` define o produto entregue por cada projeto do Vercel:

- **web:** loja online, painel da filial, painel da matriz, PDV e página de apresentação;
- **app:** somente a loja online. No computador abre dentro de uma moldura de celular com QR Code, e o `proxy.ts` redireciona qualquer rota administrativa.

## Segurança

| Camada | Medida |
|---|---|
| Banco | RLS em todas as tabelas de negócio; funções `security definer` com `search_path` fixo; permissões de execução por papel (anon, authenticated, service_role) |
| Regras | Preço, estoque, promoção e mínimo calculados no banco; o cliente nunca envia preço |
| Servidor | Chave secreta só no servidor; validação de entrada nas Server Actions; limite de upload de 4,5 MB |
| Arquivos | Notas fiscais em bucket privado, por pasta `tenant/loja`, lidas por URL assinada |
| Venda de álcool | Confirmação de maioridade e aviso de documento na entrega |

Um defeito de permissão encontrado pelos testes de API está descrito no [Registro de Testes](06-Plano-e-Registro-de-Testes.md#defeitos-encontrados) e corrigido na migração `000009`.

## Implantação

| Ambiente | Como |
|---|---|
| Demonstração | Vercel (web + app) + Supabase São Paulo, deploy automático a cada push na `main` |
| Preview | Cada branch publicada ganha uma URL própria no Vercel |
| Empresa | `docker compose up -d --build` (web na porta 3000, app na 3001) apontando para o Supabase ou um Postgres próprio |

Passo a passo em [`docs/04-deploy.md`](../04-deploy.md) e no [Runbook](../mercado/runbook.md).
