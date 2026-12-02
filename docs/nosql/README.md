# Modelo de dados NoSQL (documental) — SuaAdega24hrs

Esta pasta comprova a **seleção, a avaliação e a implementação de um modelo de dados NoSQL** no SuaAdega24hrs, como pedem as habilidades **H25a** e **H25b** do projeto (Etapas 2, 3 e 4).

**Em uma frase:** o núcleo transacional (estoque, pedido, pagamento, promoção) continua relacional, com consistência forte. As partes do domínio que têm **forma de documento** foram modeladas como **documentos JSON** no próprio PostgreSQL (tipo `JSONB`), com índice invertido **GIN**, consultas por conteúdo e agregações, como num banco de documentos (MongoDB, Firestore). É **persistência poliglota dentro de um único motor de banco**.

| Documento | Conteúdo |
|---|---|
| [01 — Seleção e avaliação do modelo](01-selecao-e-avaliacao.md) | Por que documental (e não chave-valor, colunar ou grafo); JSONB × MongoDB; critérios objetivos; trade-offs (H25a) |
| [02 — Modelagem dos documentos](02-modelagem-dos-documentos.md) | Estrutura de cada coleção, exemplos reais por categoria, esquema na leitura, diagrama |
| [03 — Implementação](03-implementacao.md) | Migração, índices, funções de consulta e agregação, API REST, telas, equivalência com MongoDB (H25b) |
| [04 — Evidências e testes](04-evidencias-e-testes.md) | Testes automatizados, plano de execução com o índice, medição de desempenho, capturas de tela |

## Onde está no código

| O quê | Arquivo |
|---|---|
| Migração (tabelas, índices, funções, gatilho, carga das fichas) | [`supabase/migrations/20261202000011_modelo_documental.sql`](../../supabase/migrations/20261202000011_modelo_documental.sql) |
| Fonte das fichas (150 documentos) e esquemas de leitura | [`supabase/fichas.json`](../../supabase/fichas.json) |
| Leitura na aplicação (ficha técnica e filtros) | [`src/lib/ficha.ts`](../../src/lib/ficha.ts) |
| Tela da categoria com filtros pela ficha | [`src/app/(loja)/categoria/[slug]/page.tsx`](../../src/app/(loja)/categoria/[slug]/page.tsx) |
| Tela do produto com a ficha técnica | [`src/app/(loja)/produto/[slug]/page.tsx`](../../src/app/(loja)/produto/[slug]/page.tsx) |
| Testes do banco (11 casos) | [`tests/db/documental.test.mjs`](../../tests/db/documental.test.mjs) |
| Testes de contrato da API (3 casos) | [`tests/api/casos.mjs`](../../tests/api/casos.mjs) |
| Teste de interface (Playwright) | [`tests/e2e/loja.spec.ts`](../../tests/e2e/loja.spec.ts) |
| Especificação da API (Swagger) | [`docs/api/openapi.json`](../api/openapi.json), grupo **Documental (NoSQL)** |

## Mapa para a rubrica

| Habilidade | Evidência |
|---|---|
| **H25a** — selecionar e avaliar corretamente o modelo de dados NoSQL para o contexto | [01](01-selecao-e-avaliacao.md): comparação dos 4 modelos NoSQL frente aos padrões de acesso do sistema, matriz de decisão com pesos, JSONB × MongoDB × Firestore, riscos e mitigação. [02](02-modelagem-dos-documentos.md): modelagem orientada a consulta. |
| **H25b** — implementar corretamente as funcionalidades de armazenamento e recuperação com NoSQL | [03](03-implementacao.md): gravação (carga de 150 fichas, gatilho do log de eventos), recuperação por conteúdo (`@>`), agregação (facetas), API REST e telas. [04](04-evidencias-e-testes.md): 11 testes de banco, 3 de API e 1 de interface passando; plano de execução usando o índice GIN. |
