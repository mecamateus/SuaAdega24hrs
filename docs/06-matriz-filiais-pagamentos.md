# Matriz, filiais e pagamento online

## Estrutura

- **Empresa (tenant)** → uma **matriz** (centro de distribuição) + N **filiais** (tabela `lojas`, coluna `tipo`).
- Cada filial tem **estoque próprio** (`estoque` por `loja_id`), **loja online própria** (`/f/<slug>`),
  WhatsApp, chave Pix, taxa de entrega e pedido mínimo próprios.
- A matriz não vende online; ela abastece as filiais.

## Acessos

| Perfil | Onde | O que faz |
|---|---|---|
| Cliente | loja online (`/`, `/f/<slug>`) | escolhe a filial, monta o carrinho, paga (Pix, cartão, NuPay) e o pedido abre no WhatsApp da filial |
| Admin da filial (`admin_filial`, `membros.loja_id` = filial) | `/admin`, `/pdv` | pedidos, estoque, compras locais com nota (e cadastro de produto novo), perdas/ajustes, reposição da matriz, configurações |
| Admin da matriz (`admin_matriz`/`dono`, `membros.loja_id` nulo) | `/matriz` (+ qualquer `/admin`) | visão de todas as filiais, atividade das filiais (compras com nota, perdas, ajustes), cadastro de filiais, reposição, estoque da rede |

A RLS (`pode_na_loja`, `eh_matriz`) garante no banco que a equipe de uma filial só enxerga e altera a própria filial.

## Reposição (filial → matriz)

1. Filial pede (`solicitar_estoque`) — status **pendente**.
2. Matriz aprova total/parcial (`enviar_solicitacao`) — sai do estoque da matriz, status **enviada** (em trânsito).
3. Filial confirma o recebimento (`receber_solicitacao`) — entra no estoque da filial, status **recebida**.
   A matriz pode **recusar**; a filial pode **cancelar** enquanto estiver pendente.

## Compras locais (filial compra de fornecedor da região)

- Tela **Compras locais** no painel da filial (`/admin/compras`), função `registrar_compra`.
- **Nota fiscal obrigatória**: foto da nota, PDF ou foto do cupom (JPG/PNG/WEBP/PDF, até 4 MB; fotos são reduzidas no celular antes do envio).
  O servidor confere o tipo pelo conteúdo do arquivo. Fica no Storage privado `notas-fiscais/<empresa>/<filial>/…`;
  só a filial dona e a matriz abrem (link assinado de 5 minutos).
- Na mesma compra a filial pode **cadastrar produto novo** (nome, categoria, preço de venda, custo…). Ele ganha SKU `LOC-XXX-nnn`
  e fica **exclusivo daquela filial** (aparece só na loja online dela; na matriz aparece marcado como “local”).
- A filial **não lança entrada direta**: mercadoria só entra por compra com nota ou por reposição da matriz.
  Perda, saída avulsa e ajuste de inventário continuam manuais, com **motivo obrigatório**.

## Transparência para a matriz

`/matriz/atividade`: compras locais com a nota, produtos novos, perdas (com valor), ajustes, saídas e reposições de todas as filiais,
com filtro por filial e por tipo. A visão geral da matriz mostra o resumo dos últimos 7 dias. View SQL: `atividade_rede`.

- **Incluir em todas as filiais**: no card da compra (atividade) e no estoque da rede, a matriz leva um produto local
  para o catálogo de todas (`incluir_produto_na_rede`); nas outras filiais ele começa com estoque zero.
- **Alertas de estoque** (sino no topo dos dois painéis): compras locais, perdas, ajustes, saídas e reposição dos últimos 3 dias.
  Matriz vê a rede toda; filial vê o que afeta a própria filial. Contador de não vistos e aviso flutuante quando chega algo novo
  com a tela aberta (Supabase Realtime; na demonstração, atualiza a cada 15 s).

Lançamento manual: `movimentar_estoque(p_loja, …)` (entrada direta só na matriz). Tudo gera histórico em `movimentacoes_estoque`.

## Pagamento online

1. `criar_pedido` reserva o estoque da filial e cria o pedido com `status_pagamento = aguardando` (expira em 30 min).
2. O servidor gera a cobrança (`src/lib/pagamentos.ts`). Pix: QR + copia e cola.
3. O gateway confirma pelo webhook `/api/pagamentos/webhook` → `registrar_pagamento` (idempotente).
   Aprovado: pedido **confirmado** (em preparação) e aparece no painel da filial. Recusado/expirado: estoque devolvido.
4. A tela do cliente detecta a aprovação e abre a conversa no WhatsApp da filial com itens, total, endereço e "em preparação".

`expirar_pagamentos()` deve rodar a cada 5 min (pg_cron) para devolver reservas não pagas.

### Para ligar um gateway real

- Variáveis: `PAGAMENTO_GATEWAY`, `PAGAMENTO_WEBHOOK_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`.
- Pix e cartão: Mercado Pago, Pagar.me, EBANX e outros. **NuPay** precisa de um provedor que o ofereça
  (ex.: EBANX tem NuPay na API) ou integração direta com o Nubank.
- Cartão: usar o SDK/tokenização do provedor no navegador — o número do cartão nunca passa pelo nosso servidor.
- Implementar o provedor em `iniciarPagamento` e a validação de assinatura dele no webhook.

### WhatsApp

Hoje o pedido abre a conversa **do lado do cliente** (link `wa.me` com a mensagem pronta; o cliente toca em enviar).
Para a filial receber automaticamente, sem depender do cliente, o próximo passo é a **WhatsApp Business Platform (Cloud API)**
disparando uma mensagem-modelo no `registrar_pagamento`.

## Demonstração

Sem Supabase, um banco em memória (`src/lib/demo/store.ts`) segue as mesmas regras. Em `/login` escolhe-se o perfil
(matriz ou uma filial). O pagamento tem botões para simular o retorno do banco. Os dados reiniciam quando o servidor reinicia.
