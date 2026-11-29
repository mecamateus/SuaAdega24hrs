# ADR-0001 — Monólito modular com regras críticas no Postgres

**Status:** aceita · **Data:** 2026-11

## Contexto
A especificação acadêmica previa 10 microsserviços, Kafka, Kubernetes e bancos NoSQL. Uma rede de adegas gera centenas de pedidos por dia por loja. As regras mais sensíveis (não vender o que acabou, preço correto, promoção limitada) dependem de consistência forte entre estoque, pedido e promoção.

## Decisão
Um único app Next.js, organizado por domínio (`loja`, `admin`, `matriz`, `pdv`, `actions/*`), com as regras críticas implementadas como **funções SQL transacionais** (`criar_pedido`, `registrar_compra`, `enviar_solicitacao`…) e o acesso protegido por **Row Level Security**.

## Alternativas consideradas
- **Microsserviços com eventos:** consistência eventual exigiria sagas e compensações para algo que uma transação resolve. O custo fixo é incompatível com o porte do cliente.
- **Regras só no servidor Node:** ficariam sujeitas a condições de corrida entre instâncias e seriam contornáveis por quem chamasse o banco direto.

## Consequências
- ✅ Consistência ACID; concorrência resolvida pelo próprio Postgres (testada em CT-05).
- ✅ Uma regra vale para todos os canais (site, app, PDV, totem) porque todos chamam a mesma função.
- ⚠️ Lógica em PL/pgSQL exige testes no banco (feitos em `tests/db`).
- ⚠️ Escala vertical do banco é o limite. Para muitas redes, o caminho é separar por tenant (um banco por cliente grande).
