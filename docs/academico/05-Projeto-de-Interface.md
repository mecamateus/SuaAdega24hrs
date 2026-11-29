# Projeto de Interface

## Identidade visual

- **Tema escuro com vidro fosco** (glassmorphism), pensado para uso de madrugada e para destacar as fotos dos produtos.
- **Cor de marca âmbar** (`--marca`), remetendo à cerveja gelada e ao "24h".
- **Tipografia:** Outfit (títulos) e Inter (texto), servidas localmente.
- **Logo:** copo com bebida âmbar, duas pedras de gelo e o selo "24h".
- **Responsivo:** a mesma tela funciona no celular, no tablet do totem e no monitor do caixa.

## Mapa de telas

```mermaid
flowchart TB
  apresentacao["/apresentacao<br/>landing do projeto"]
  subgraph Loja["Loja online (cliente)"]
    vitrine["/ ou /f/&lt;filial&gt;<br/>vitrine"] --> categoria["/categoria/&lt;slug&gt;"]
    vitrine --> busca["/busca"]
    vitrine --> produto["/produto/&lt;slug&gt;"]
    produto --> carrinho["/carrinho"]
    carrinho --> pedido["/pedido/&lt;id&gt;<br/>Pix · status · WhatsApp"]
  end
  subgraph Empresa["Área da empresa"]
    login["/login<br/>escolha de perfil"] --> admin["/admin<br/>painel da filial"]
    login --> matriz["/matriz<br/>painel da matriz"]
    admin --> pdv["/pdv<br/>caixa e totem"]
  end
  apresentacao --> vitrine & login
```

## Telas

### Loja online

| Rota | Tela | Destaques |
|---|---|---|
| `/`, `/f/<filial>` | Vitrine | Filial escolhida, ofertas, categorias, verificação de idade |
| `/categoria/<slug>`, `/busca` | Listagens | Busca no topo; limpar a busca volta à vitrine |
| `/produto/<slug>` | Produto | Gelada × natural, promoção com unidades restantes |
| `/carrinho` | Checkout | Carrinho da filial, entrega ou retirada, forma de pagamento |
| `/pedido/<id>` | Acompanhamento | QR Code Pix e "copia e cola", status, botão do WhatsApp |

### Painel da filial (`/admin`)

| Rota | Tela |
|---|---|
| `/admin` | Visão geral: vendas do dia, pedidos em andamento, alertas |
| `/admin/relatorios` | Dashboard de vendas: por dia, top 10 produtos, pagamento, canal, horário, CSV |
| `/admin/pedidos` | Pedidos ao vivo com mudança de status |
| `/admin/estoque` | Saldos, mínimo, entradas e perdas, pedido de reposição |
| `/admin/compras` | Compras locais com upload de nota fiscal |
| `/admin/promocoes` | Promoções da filial e da rede |
| `/admin/reposicao` | Pedidos à matriz e confirmação de recebimento |
| `/admin/equipe`, `/admin/configuracoes` | Equipe e dados da filial |
| `/pdv` | Caixa (PDV) e totem (`?modo=totem`) |

### Painel da matriz (`/matriz`)

| Rota | Tela |
|---|---|
| `/matriz` | Visão da rede: faturamento, filiais, reposições, compras, perdas |
| `/matriz/relatorios` | Dashboard da rede + ranking de filiais |
| `/matriz/filiais` | Cadastro e configuração de filiais |
| `/matriz/atividade` | Compras locais com notas fiscais e movimentações de todas as filiais |
| `/matriz/reposicao` | Aprovar e enviar reposições (total ou parcial) |
| `/matriz/produtos` | Catálogo único e "incluir em todas as filiais" |
| `/matriz/estoque`, `/matriz/pedidos` | Estoque e pedidos de toda a rede |
| `/matriz/promocoes`, `/matriz/equipe` | Promoções da rede e equipe |

## Fluxo principal: compra online

```mermaid
sequenceDiagram
  actor C as Cliente
  participant L as Loja (Next.js)
  participant DB as Postgres
  participant W as WhatsApp da filial
  C->>L: adiciona itens no carrinho da filial
  C->>L: finaliza (Pix)
  L->>DB: criar_pedido(filial, itens sem preço)
  DB-->>DB: baixa estoque, aplica promoção, calcula total
  DB-->>L: pedido nº, total, expira_em
  L-->>C: QR Code Pix + copia e cola
  C->>L: paga
  L->>DB: registrar_pagamento (servidor)
  L-->>C: "Pagamento aprovado"
  L->>W: abre conversa com itens e "em preparação"
```
