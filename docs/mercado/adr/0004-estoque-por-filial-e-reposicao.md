# ADR-0004 — Estoque por filial com reposição rastreada

**Status:** aceita · **Data:** 2026-11

## Contexto
Cada filial vende do próprio estoque físico. A matriz é centro de distribuição e não vende online. As filiais também compram de fornecedores locais.

## Decisão
- `estoque` com chave `(loja_id, produto_id)`. Toda alteração passa por função e gera `movimentacoes_estoque`.
- Reposição como entidade própria (`solicitacoes_estoque`): pedida pela filial, enviada (total ou parcial) pela matriz e confirmada no recebimento, com transferência registrada nas duas pontas.
- Compra local (`compras`) **exige nota fiscal** no Storage privado. Produto novo cadastrado assim nasce exclusivo da filial até a matriz incluí-lo na rede.

## Consequências
- ✅ Transparência total para a matriz: cada unidade tem origem registrada.
- ✅ Carrinho do cliente separado por filial, coerente com o estoque.
- ⚠️ Transferências em trânsito não aparecem como saldo em nenhuma loja até o recebimento (comportamento desejado).
