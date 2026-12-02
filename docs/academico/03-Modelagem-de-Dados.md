# Modelagem de Dados

Banco relacional **PostgreSQL 16** (Supabase). O esquema é criado pelas migrações em [`supabase/migrations`](../../supabase/migrations), aplicadas em ordem. O catálogo de demonstração vem de [`supabase/seed.sql`](../../supabase/seed.sql), gerado por `npm run seed:gerar`.

## Princípios

- **Multiempresa (tenant) e multifilial (loja):** todas as tabelas de negócio têm `tenant_id`, e as operacionais também têm `loja_id`.
- **Estoque por loja:** chave composta `(loja_id, produto_id)`. A coluna `quantidade` não pode ser alterada diretamente pela API, só pelas funções.
- **Histórico imutável:** toda alteração de saldo gera uma linha em `movimentacoes_estoque` com o saldo resultante.
- **Preço congelado no item:** `itens_pedido.preco_unitario` guarda o preço do momento da venda, e unidades vendidas em promoção apontam para o lote (`promocao_id`).

## Diagrama entidade-relacionamento

```mermaid
erDiagram
  TENANTS ||--o{ LOJAS : possui
  TENANTS ||--o{ CATEGORIAS : organiza
  TENANTS ||--o{ PRODUTOS : cataloga
  TENANTS ||--o{ MEMBROS : emprega
  LOJAS ||--o{ MEMBROS : "lota (null = matriz)"
  LOJAS ||--o{ ESTOQUE : guarda
  PRODUTOS ||--o{ ESTOQUE : "saldo por loja"
  CATEGORIAS ||--o{ PRODUTOS : agrupa
  LOJAS ||--o{ PEDIDOS : recebe
  PEDIDOS ||--|{ ITENS_PEDIDO : contem
  PRODUTOS ||--o{ ITENS_PEDIDO : vendido
  PROMOCOES ||--o{ ITENS_PEDIDO : "lote usado"
  PRODUTOS ||--o{ PROMOCOES : "em oferta"
  LOJAS ||--o{ PROMOCOES : "escopo (null = rede)"
  LOJAS ||--o{ MOVIMENTACOES_ESTOQUE : registra
  PRODUTOS ||--o{ MOVIMENTACOES_ESTOQUE : movimenta
  PEDIDOS ||--o{ MOVIMENTACOES_ESTOQUE : origina
  COMPRAS ||--o{ MOVIMENTACOES_ESTOQUE : origina
  LOJAS ||--o{ COMPRAS : "compra local"
  COMPRAS ||--|{ ITENS_COMPRA : contem
  PRODUTOS ||--o{ ITENS_COMPRA : comprado
  LOJAS ||--o{ SOLICITACOES_ESTOQUE : "pede (destino)"
  LOJAS ||--o{ SOLICITACOES_ESTOQUE : "envia (origem = matriz)"
  SOLICITACOES_ESTOQUE ||--|{ ITENS_SOLICITACAO : contem
  PRODUTOS ||--o{ ITENS_SOLICITACAO : solicitado

  TENANTS {
    uuid id PK
    text slug
    text nome
    numeric taxa_entrega
    numeric pedido_minimo
  }
  LOJAS {
    uuid id PK
    uuid tenant_id FK
    text slug
    tipo_loja tipo
    text whatsapp
    text chave_pix
    boolean ativo
  }
  MEMBROS {
    uuid user_id PK
    uuid tenant_id PK
    uuid loja_id FK
    papel_usuario papel
    text email
  }
  PRODUTOS {
    uuid id PK
    uuid categoria_id FK
    text nome
    numeric preco
    boolean vende_gelada
    uuid loja_exclusiva_id FK
  }
  ESTOQUE {
    uuid loja_id PK
    uuid produto_id PK
    int quantidade
    int minimo
  }
  PEDIDOS {
    uuid id PK
    bigint numero
    uuid loja_id FK
    canal_venda canal
    status_pedido status
    status_pagamento status_pagamento
    numeric total
    timestamptz expira_em
  }
  ITENS_PEDIDO {
    bigint id PK
    uuid pedido_id FK
    uuid produto_id FK
    numeric preco_unitario
    int quantidade
    uuid promocao_id FK
  }
  PROMOCOES {
    uuid id PK
    uuid produto_id FK
    uuid loja_id FK
    numeric preco
    int quantidade
    int vendidas
    timestamptz fim
    text motivo_encerramento
  }
  MOVIMENTACOES_ESTOQUE {
    bigint id PK
    uuid loja_id FK
    uuid produto_id FK
    tipo_movimentacao tipo
    int quantidade
    int saldo_apos
    uuid pedido_id FK
    uuid compra_id FK
  }
  COMPRAS {
    uuid id PK
    uuid loja_id FK
    text fornecedor
    text numero_nota
    text nota_path
    numeric valor_total
  }
  ITENS_COMPRA {
    uuid compra_id PK
    uuid produto_id PK
    int quantidade
    numeric custo_unitario
    boolean produto_novo
  }
  SOLICITACOES_ESTOQUE {
    uuid id PK
    uuid loja_id FK
    uuid origem_id FK
    status_solicitacao status
  }
  ITENS_SOLICITACAO {
    uuid solicitacao_id PK
    uuid produto_id PK
    int quantidade
    int enviada
  }
```

## Dicionário de dados (tabelas principais)

| Tabela | Finalidade | Observações |
|---|---|---|
| `tenants` | Empresa (rede de adegas) | Configurações padrão: taxa de entrega, pedido mínimo, horário |
| `lojas` | Matriz e filiais | `tipo` = `matriz` ou `filial`; a matriz não vende online |
| `membros` | Vínculo usuário × empresa × loja | `loja_id` nulo = acesso à rede inteira (matriz) |
| `categorias`, `produtos` | Catálogo único da rede | `loja_exclusiva_id` marca produto cadastrado por compra local de uma filial |
| `estoque` | Saldo por loja e produto | Alterado apenas por funções; `minimo` dispara alerta |
| `movimentacoes_estoque` | Histórico de todo movimento | Tipos: entrada, saída, perda, venda, estorno, ajuste, transferência |
| `pedidos`, `itens_pedido` | Vendas de todos os canais | Canais: site, app, totem, PDV, balcão |
| `promocoes` | Lotes promocionais | Encerra sozinha ao esgotar (`vendidas = quantidade`) ou vencer (`fim`) |
| `solicitacoes_estoque` | Reposição filial → matriz | Status: pendente, enviada (total ou parcial), recebida, recusada |
| `compras`, `itens_compra` | Compras locais da filial | `nota_path` obrigatório (arquivo no bucket privado `notas-fiscais`) |
| `alertas_vistos` | Último alerta visto por usuário | Cada pessoa tem o próprio "visto" |

## Funções de negócio (SQL)

| Função | Quem pode chamar | O que garante |
|---|---|---|
| `criar_pedido` | visitante e equipe | Valida filial, estoque, preço, promoção e pedido mínimo numa transação |
| `registrar_pagamento` | só o servidor | Confirma ou recusa o pagamento; recusa devolve estoque e lote de promoção |
| `expirar_pagamentos` | só o servidor (pg_cron) | Expira Pix vencido e devolve o estoque |
| `movimentar_estoque` | equipe da filial | Entrada, perda e ajuste com motivo obrigatório |
| `solicitar_estoque`, `enviar_solicitacao`, `receber_solicitacao`, `recusar_solicitacao` | filial / matriz | Fluxo completo de reposição com transferência entre lojas |
| `registrar_compra` | equipe da filial | Exige nota fiscal, cria produto novo e dá entrada no estoque |
| `criar_promocao`, `encerrar_promocao`, `encerrar_promocoes_vencidas` | matriz / filial / servidor | Lote promocional com encerramento automático |
| `incluir_produto_na_rede` | matriz | Cria o saldo do produto em todas as filiais |
| `pode_na_loja`, `eh_matriz`, `eh_membro` | usadas pela RLS | Respondem se o usuário logado pode agir naquela loja |

## Modelo documental (NoSQL)

Além do modelo relacional acima, duas partes do domínio são guardadas como **documentos JSON (JSONB)**: a **ficha técnica** de cada produto (`produtos.ficha`, com campos próprios de cada categoria) e o **log de eventos dos pedidos** (`eventos.documento`). A seleção do modelo, a modelagem dos documentos, a implementação e as evidências estão em [`docs/nosql`](../nosql/README.md).

