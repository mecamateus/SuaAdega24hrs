# Arquitetura

> **Documento histórico (primeira versão do produto, visão técnica inicial).** A arquitetura atual, com diagramas C4 e decisões registradas, está em [`docs/academico`](academico/04-Arquitetura-da-Solucao.md).

```
 Celular / PC / Tablet do caixa / Totem
            │  (PWA — mesma aplicação)
            ▼
 ┌──────────────────────── Vercel ────────────────────────┐
 │ Next.js 16                                              │
 │  Server Components ─ leem catálogo/estoque              │
 │  Server Actions    ─ criar pedido, mover estoque, etc.  │
 │  proxy.ts          ─ renova sessão nas áreas da equipe  │
 └──────────────┬──────────────────────────────────────────┘
                │ supabase-js (chave anon + sessão do usuário)
                ▼
 ┌──────────────────────── Supabase ───────────────────────┐
 │ Postgres + RLS │ Auth │ Storage (fotos) │ Realtime      │
 └─────────────────────────────────────────────────────────┘
```

## Princípios

1. **O banco é a fonte da verdade das regras críticas.** Preço, baixa de estoque, desconto e permissões ficam em funções SQL `security definer`. O front nunca envia preço: `criar_pedido` lê do banco.
2. **Estoque nunca fica negativo.** A baixa é um `update … where quantidade >= qtd` dentro da transação do pedido. Duas vendas simultâneas do último item resultam em uma venda e um erro "Estoque insuficiente", nunca em duas vendas.
3. **Toda movimentação deixa rastro.** `movimentacoes_estoque` registra o tipo, a quantidade, o saldo após, o pedido e o usuário. A coluna `quantidade` de `estoque` não pode ser alterada direto pela API (grant só na coluna `minimo`).
4. **Multi-tenant desde já.** Todas as tabelas de negócio têm `tenant_id`, e a RLS isola as adegas. Hoje cada deploy atende uma adega (`NEXT_PUBLIC_TENANT_SLUG`); no futuro, subdomínio por adega.
5. **Modo demonstração.** Sem Supabase configurado, o app roda com o catálogo de exemplo, o que é útil para mostrar o produto a clientes.

## Papéis e permissões

| Papel | Painel | PDV | Estoque | Cancelar | Entregas |
|---|---|---|---|---|---|
| dono | ✔ tudo + equipe + integrações | ✔ | ✔ | ✔ | ✔ |
| gerente | ✔ | ✔ | ✔ | ✔ | ✔ |
| estoquista | ✔ leitura | — | ✔ | — | — |
| vendedor | ✔ pedidos | ✔ | — | ✔ | — |
| cliente (anônimo) | — | totem | — | — | — |

Descontos só são aceitos de membros da equipe e até `membros.desconto_max_pct`.

## Fluxos

**Pedido pelo site:** carrinho (localStorage) → Server Action `criarPedido` → RPC `criar_pedido` (valida, baixa estoque, grava itens com preço do banco) → Realtime avisa o painel → a equipe avança: pendente → confirmado → em preparo → pronto → saiu para entrega (a própria loja entrega) → entregue.

**Venda no balcão (PDV):** igual, com `canal = 'pdv'`. Exige vendedor logado e nasce `entregue`.

**Totem:** o cliente monta o pedido sozinho (`canal = 'totem'`, sem login), paga no caixa e retira.

**Cancelamento:** `cancelar_pedido` devolve cada item ao estoque com movimentação `estorno`.

**Entrega:** feita e administrada por cada loja. No painel da filial o pedido de entrega passa de *pronto* para *saiu para entrega* e depois *entregue*. Não há app de entregador.

## Fotos dos produtos

As imagens ficam no **Supabase Storage** (bucket público `produtos`), e a URL vai em `produtos.imagem_url`. Os campos `imagem_credito` e `imagem_credito_url` guardam autor e licença quando a foto não é da própria adega, e esse crédito aparece na página do produto.

O catálogo de demonstração usa fotos de licença livre:
- **Open Food Facts** (CC BY-SA): fotos de embalagens enviadas por voluntários, ligadas ao EAN do produto.
- **Wikimedia Commons**: gelo, carvão e copos (CC BY-SA / CC0).

Para o cliente real, o ideal é trocar por fotos tiradas na própria loja. Não use fotos de sites de marcas ou de lojas, porque elas têm direitos autorais.
