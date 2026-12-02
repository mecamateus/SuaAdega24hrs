# 02 — Modelagem dos documentos

A modelagem foi feita **orientada à consulta**, como se faz em bancos de documentos: primeiro listamos as perguntas que o sistema precisa responder, depois desenhamos o documento para respondê-las sem *joins*.

| Pergunta do sistema | Quem pergunta | Como o documento responde |
|---|---|---|
| "Quais as características deste produto?" | Cliente, na página do produto | Lê o documento inteiro de uma vez (`produtos.ficha`) |
| "Quais vinhos são da Argentina / levam Malbec / são suaves?" | Cliente, nos filtros da categoria | `ficha @> {"pais":"Argentina"}`, `ficha @> {"uvas":["Malbec"]}` com índice GIN |
| "Quais filtros oferecer nesta categoria e quantos produtos há em cada um?" | Tela da categoria | Agregação dos campos de todos os documentos da categoria (facetas) |
| "O que aconteceu com o pedido #1136 e quando?" | Gerente, matriz, auditoria | Documentos da coleção `eventos` com `documento @> {"pedido": "<id>"}` |
| "Quais pedidos do site tinham Heineken?" | Relatórios | `eventos.documento @> {"canal":"site","itens":[{"nome":"Heineken Long Neck 330ml"}]}` |

## Coleções

```mermaid
erDiagram
  CATEGORIAS ||--o{ PRODUTOS : "agrupa"
  LOJAS ||--o{ EVENTOS : "registra"
  PEDIDOS ||..o{ EVENTOS : "gera (gatilho)"
  CATEGORIAS {
    uuid id
    text slug
    jsonb esquema_ficha "lista de campos esperados e rótulos"
  }
  PRODUTOS {
    uuid id
    text nome
    numeric preco
    jsonb ficha "documento flexível por categoria"
  }
  EVENTOS {
    bigint id
    uuid loja_id
    text tipo "pedido.criado | pedido.status"
    jsonb documento "retrato do pedido"
    timestamptz criado_em
  }
```

As colunas relacionais (`id`, `preco`, `loja_id`...) seguem fazendo o papel de chave, preço e isolamento por loja. O conteúdo variável fica no campo `jsonb`, que é o documento.

## 1. Documento `ficha` (um por produto)

Cada categoria tem sua forma. Exemplos reais do catálogo ([`supabase/fichas.json`](../../supabase/fichas.json)):

**Cerveja** — Colorado Appia
```json
{ "estilo": "Wheat Ale com mel", "origem": "Brasil", "amargor": "baixo",
  "harmoniza": ["sobremesas", "queijos suaves"], "artesanal": true }
```

**Vinho** — Alamos Malbec
```json
{ "tipo": "tinto", "uvas": ["Malbec"], "pais": "Argentina", "regiao": "Mendoza",
  "docura": "seco", "harmoniza": ["carnes vermelhas", "churrasco"] }
```

**Destilado** — Johnnie Walker Black Label
```json
{ "tipo": "Blended Scotch Whisky", "origem": "Escócia", "base": "malte e grãos",
  "drinks": ["whisky com gelo", "old fashioned"], "envelhecimento_anos": 12 }
```

**Energético** — Red Bull Sugarfree
```json
{ "sabor": "tradicional", "sem_acucar": true }
```

**Gelo** — Gelo em cubos 10 kg
```json
{ "tipo": "gelo", "formato": "cubos", "peso_kg": 10 }
```

**Snack** — Pringles Creme e Cebola
```json
{ "tipo": "batata chips", "sabor": "creme e cebola", "peso_g": 104 }
```

Decisões de modelagem:

- **Listas embutidas** (`uvas`, `harmoniza`, `drinks`, `usar_em`) em vez de tabelas de ligação: são lidas sempre junto com o produto e filtradas por pertinência (`@>` com lista).
- **Tipos nativos** do JSON: número para `peso_kg` e `envelhecimento_anos`, booleano para `sem_acucar`, `artesanal`, `com_gas`. A busca `{"sem_acucar": true}` não confunde com o texto `"true"`.
- **Campos ausentes em vez de nulos**: um produto só tem as chaves que se aplicam a ele. Nada de colunas vazias.
- **Campos fixos continuam colunas**: preço, estoque, volume e teor alcoólico já eram colunas usadas em regras (preço do pedido, aviso 18+). Eles não foram duplicados no documento.

## 2. Esquema na leitura (`categorias.esquema_ficha`)

Bancos de documentos não impõem esquema na escrita. Para a tela continuar organizada, cada categoria guarda **um documento de esquema**: quais campos costumam existir, em que ordem e com que rótulo.

```json
[ {"chave": "tipo", "rotulo": "Tipo"}, {"chave": "uvas", "rotulo": "Uvas"},
  {"chave": "pais", "rotulo": "País"}, {"chave": "regiao", "rotulo": "Região"},
  {"chave": "linha", "rotulo": "Linha"}, {"chave": "docura", "rotulo": "Doçura"},
  {"chave": "harmoniza", "rotulo": "Harmoniza com"} ]
```

Esse esquema **não bloqueia** campos novos. Se um vinho ganhar `"premiacao": "Ouro 2025"`, a gravação é aceita, a busca funciona e a tela mostra o campo no fim da ficha, com o nome da chave formatado. Isso é testado em [`tests/db/documental.test.mjs`](../../tests/db/documental.test.mjs).

## 3. Documento `eventos` (um por mudança no pedido)

Exemplo real gravado pelo gatilho:

```json
{
  "pedido": "cca74c2e-2560-4ab7-902d-6f756c4ba9a0",
  "numero": 1136,
  "canal": "site",
  "status": "confirmado",
  "status_anterior": "pendente",
  "forma_pagamento": "pix",
  "tipo_entrega": "retirada",
  "subtotal": 89.80,
  "desconto": 0,
  "total": 89.80,
  "itens": [
    { "produto": "6d3acf20-…", "nome": "Vodka Smirnoff 998ml", "quantidade": 2, "preco": 44.90, "gelada": false }
  ]
}
```

Decisões de modelagem:

- **Documento autocontido (desnormalizado)**: nome e preço do item são copiados no momento do evento. Se o produto mudar de nome ou de preço depois, o histórico continua mostrando o que foi vendido de fato.
- **Só inserção**: nenhum evento é alterado ou apagado pela API. A tabela não tem permissão de escrita para os papéis públicos.
- **Chaves de acesso fora do documento**: `loja_id` e `criado_em` são colunas, para o isolamento por loja (RLS) e a ordenação por data usarem índice B-tree comum.
