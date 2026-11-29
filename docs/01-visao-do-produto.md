# Visão do produto

> **Documento histórico (primeira versão do produto, foco em uma loja).** A descrição atual, com matriz e filiais, está em [`docs/academico`](academico/README.md).

## Em uma frase

Uma adega 24 horas vende pelo site, pelo celular, no balcão e no totem **a partir de um único estoque**, e nunca vende o que já acabou.

## Para quem

O foco agora é **uma adega real com uma loja**, aberta de madrugada, que faz delivery próprio. O SaaS com muitas distribuidoras continua no horizonte (o banco já é multi-tenant), mas só depois que o primeiro cliente estiver operando de verdade.

As personas da documentação original continuam valendo ([`origem/03`](origem/03-Perfis-de-Usuarios-e-Personas.md)): Ricardo (dono), Fernanda (estoque), Diego (caixa) e Camila (cliente). O entregador (Wellington) saiu do escopo: a entrega é feita por cada loja.

## O que mudou em relação ao projeto acadêmico

| Tema | Projeto original (Etapa 1) | SuaAdega24hrs |
|---|---|---|
| Objetivo | Especificação para avaliação | Produto em produção com cliente real |
| Arquitetura | 10 microsserviços, Kafka, Kubernetes | Monólito modular em Next.js + Supabase |
| Banco | NoSQL poliglota (MongoDB, Cassandra, Elasticsearch, Redis) | Postgres com RLS (multi-tenant), funções transacionais |
| Hospedagem | Contêineres orquestrados | Vercel + Supabase (custo próximo de zero no início) |
| Mobile | App nativo (React Native/Flutter) + modo PDV | PWA: a mesma base instalada no celular, no tablet do caixa e no totem |
| Estoque em tempo real | Eventos via message broker | Baixa atômica no Postgres + Supabase Realtime |
| iFood / 99Food / Uber | Adaptadores desde o início | Fase 3 (o schema já tem `externo_id` e `integracoes_marketplace`) |
| Venda de álcool | Não abordado | Confirmação de 18+ no site, aviso legal e documento na entrega |
| Diferencial "24h" | Não existia | Marca, cópia e operação pensadas para a madrugada: gelo, carvão, bebida gelada |

### Por que trocar microsserviços por um monólito

Uma adega com uma loja gera algumas centenas de pedidos por dia. Isso cabe com folga em um Postgres. Microsserviços trariam custo fixo de infraestrutura, latência e muitas peças móveis sem nenhum ganho nessa escala. A separação por domínio continua, mas **dentro do código**:

| Microsserviço original | Onde vive agora |
|---|---|
| IAM | Supabase Auth + tabela `membros` (papéis) |
| Tenants | `tenants`, `lojas` |
| Catálogo | `categorias`, `produtos`, `fornecedores` |
| Estoque | `estoque`, `movimentacoes_estoque`, função `movimentar_estoque` |
| Vendas/Pedidos | `pedidos`, `itens_pedido`, função `criar_pedido` |
| Pagamentos | Pix (BR Code), cartão e NuPay, simulados na demonstração; função `registrar_pagamento` só pelo servidor |
| Integração marketplaces | `integracoes_marketplace` + rotas de webhook (Fase 3) |
| Entregadores | Fora do escopo: cada loja faz a própria entrega (removido na migração `000010`) |
| Relatórios | view `vendas_por_loja` + telas `/admin/relatorios` e `/matriz/relatorios` |
| Notificações | Supabase Realtime (fila ao vivo) + Web Push (Fase 2) |

Se um dia a escala pedir, qualquer domínio pode ser extraído, porque as regras já estão isoladas em funções SQL e Server Actions.

## Requisitos

Os requisitos funcionais RF-01 a RF-39 e os não funcionais RNF-01 a RNF-16 da [documentação original](origem/05-Requisitos-Funcionais-e-Nao-Funcionais.md) seguem como referência, com estas revisões:

- **RNF-01, RNF-02, RNF-08 e RNF-16** (microsserviços, NoSQL, broker, Kubernetes) foram **substituídos** pela arquitetura descrita em [02-arquitetura.md](02-arquitetura.md).
- **RNF-06** (base única para app e PDV/totem) foi **mantido**, agora via PWA.
- **RF-34** e o módulo de entregadores foram **retirados**: a entrega é feita e administrada por cada loja.
- **Novos:**
  - **RF-40**: confirmar maioridade antes de exibir a loja.
  - **RF-41**: permitir escolher bebida gelada ou natural por item.
  - **RF-42**: aplicar pedido mínimo e taxa de entrega configuráveis pela adega.
  - **RF-43**: registrar o histórico de toda movimentação de estoque, com saldo após cada uma.
