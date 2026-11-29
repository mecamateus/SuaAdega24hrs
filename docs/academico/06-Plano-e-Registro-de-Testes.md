# Plano e Registro de Testes

## Estratégia

Pirâmide em três camadas, todas automatizadas e executadas no GitHub Actions a cada push e pull request ([`.github/workflows/ci.yml`](../../.github/workflows/ci.yml)):

| Camada | Ferramenta | Onde roda | O que prova |
|---|---|---|---|
| **Banco de dados** | `node:test` + `pg` | PostgreSQL 16 recriado do zero (migrações + seed) | Regras de negócio, concorrência, permissões e RLS |
| **API (contrato)** | `node:test` + especificação **OpenAPI 3** | API REST real do Supabase, só com a chave pública | Rotas documentadas respondem como o contrato diz e escritas indevidas são barradas |
| **Front-end (E2E)** | **Playwright** (Chromium) | `next start` em modo demonstração | Fluxos do usuário de ponta a ponta |

Além disso: **ESLint**, **checagem de tipos** (TypeScript) e **build de produção** em todo push.

O banco de teste emula o Supabase ([`tests/db/bootstrap.sql`](../../tests/db/bootstrap.sql)): papéis `anon`, `authenticated` e `service_role`, `auth.uid()` lido do JWT e, principalmente, as **permissões padrão do Supabase**, que dão EXECUTE em toda função nova diretamente aos papéis da API.

## Como executar

```bash
npm run test:db    # banco (precisa de PGHOST/PGPORT/PGUSER/PGPASSWORD)
npm run test:api   # API (precisa de SUPABASE_URL e SUPABASE_PUBLISHABLE_KEY)
npm run build && npm run test:e2e   # front (Playwright sobe o servidor sozinho)
```

Os resultados ficam em `tests/.resultados/*.json` e alimentam a seção **Testes** da página `/apresentacao`, onde cada teste mostra o próprio código.

## Casos de teste

### Banco de dados — [`tests/db/regras.test.mjs`](../../tests/db/regras.test.mjs)

| ID | Caso | Requisito | Resultado |
|---|---|---|---|
| CT-01 | Venda online baixa o estoque da filial e registra a movimentação | RF-10, RNF-08 | ✅ |
| CT-02 | O preço do pedido vem do catálogo, nunca do navegador | RNF-02 | ✅ |
| CT-03 | A matriz não vende online | RF-01 | ✅ |
| CT-04 | Pedido online abaixo do mínimo é recusado | RF-05 | ✅ |
| CT-05 | Duas vendas simultâneas do último item: só uma passa | RNF-01 | ✅ |
| CT-06 | Lote promocional: o excedente sai pelo preço cheio e a promoção encerra ao esgotar | RF-22 | ✅ |
| CT-07 | Pix não pago expira e devolve o estoque sozinho | RNF-09 | ✅ |
| CT-08 | Só o servidor confirma pagamento | RNF-03 | ✅ (após correção) |
| CT-09 | Rotinas internas não são chamáveis pela API | RNF-03 | ✅ (após correção) |
| CT-10 | O gerente da Savassi não enxerga pedidos da Pampulha | RNF-03 | ✅ |
| CT-11 | O admin da matriz enxerga as filiais da rede | RF-17 | ✅ |
| CT-12 | Visitante anônimo não lê pedidos | RNF-03 | ✅ |
| CT-13 | Compra local sem nota fiscal é recusada | RF-13 | ✅ |

### API REST — [`tests/api/casos.mjs`](../../tests/api/casos.mjs) contra [`docs/api/openapi.json`](../api/openapi.json)

| ID | Caso | Rota | Resultado |
|---|---|---|---|
| CT-20 | Catálogo público devolve produtos com preço | `GET /produtos` | ✅ |
| CT-21 | Rede de lojas traz a matriz e as filiais | `GET /lojas` | ✅ |
| CT-22 | Vitrine de ofertas responde só com lotes restantes | `GET /promocoes_vigentes` | ✅ |
| CT-23 | Pedidos são privados | `GET /pedidos` | ✅ |
| CT-24 | Cadastro de produto sem login é barrado | `POST /produtos` | ✅ |
| CT-25 | Alterar preço sem login não altera nada | `PATCH /produtos` | ✅ |
| CT-26 | `criar_pedido` recusa filial inexistente | `POST /rpc/criar_pedido` | ✅ |
| CT-27 | `criar_pedido` recusa venda online da matriz | `POST /rpc/criar_pedido` | ✅ |
| CT-28 | Navegador não confirma pagamento | `POST /rpc/registrar_pagamento` | ❌ → ✅ após migração 000009 (aplicada em 28/11/2026) |
| CT-29 | Navegador não recria dados de demonstração | `POST /rpc/demo_reiniciar` | ✅ |

### Front-end — [`tests/e2e/loja.spec.ts`](../../tests/e2e/loja.spec.ts)

| ID | Caso | Requisito | Resultado |
|---|---|---|---|
| CT-40 | Verificação de idade bloqueia a loja até confirmar | RF-04 | ✅ |
| CT-41 | Buscar e apagar a busca volta para a vitrine | RF-03 | ✅ |
| CT-42 | O carrinho é separado por filial | RF-02 | ✅ |
| CT-43 | Checkout com Pix gera BR Code e, pago, abre o WhatsApp | RF-06, RF-07 | ✅ |
| CT-44 | Admin da matriz entra sem senha e vê a rede | RF-17 | ✅ |
| CT-45 | Filial pede reposição e a matriz aprova o envio | RF-12, RF-20 | ✅ |
| CT-46 | Filial não acessa o painel da matriz | RNF-03 | ✅ |
| CT-47 | Relatórios da matriz mostram rankings e exportam CSV | RF-23 | ✅ |
| CT-48 | "Abrir o caixa" na apresentação entra direto na tela de venda | RF-14 | ✅ |
| CT-49 | Pix na demonstração é aprovado sozinho ao chegar à etapa final | RF-06, RE-02 | ✅ |

## Defeitos encontrados

### DEF-01 — Funções internas executáveis pela API pública (severidade alta)

- **Como foi encontrado:** o caso CT-28, executado contra a API real, recebeu `400 "Pedido não encontrado"` em vez de "permissão negada". Ou seja, a função `registrar_pagamento` **executou** a pedido de um visitante anônimo.
- **Causa:** o Supabase concede EXECUTE em toda função nova do schema `public` **diretamente** aos papéis `anon` e `authenticated` (privilégios padrão). As migrações faziam `revoke … from public`, que remove só a concessão ao pseudo-papel PUBLIC e não as concessões diretas. O banco de teste local não reproduzia esse comportamento, então os testes de banco passavam.
- **Impacto:** quem conhecesse o ID de um pedido poderia marcá-lo como pago sem pagar. `expirar_pagamentos` e `encerrar_promocoes_vencidas` também podiam ser disparadas por qualquer pessoa.
- **Correção:**
  1. o bootstrap dos testes passou a imitar os privilégios padrão do Supabase, e CT-08 e CT-09 passaram a **falhar localmente**, reproduzindo o defeito;
  2. a migração [`000009_permissoes_api.sql`](../../supabase/migrations/20261128000009_permissoes_api.sql) revoga papel por papel;
  3. depois dela, todos os casos passam.
- **Lição:** testar contra o ambiente real (contrato da API) pegou o que o ambiente simulado escondia. As duas camadas se complementam.

## Critérios de aceite

- 100% dos casos de banco e de front passando no CI para fazer merge na `main`.
- Casos de API executados contra o ambiente de demonstração antes de cada apresentação.
