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
| Admin da filial (`admin_filial`, `membros.loja_id` = filial) | `/admin`, `/pdv` | pedidos, estoque, lançamento manual, pedido de reposição à matriz, configurações da filial |
| Admin da matriz (`admin_matriz`/`dono`, `membros.loja_id` nulo) | `/matriz` (+ qualquer `/admin`) | visão de todas as filiais, cadastro de filiais, aprovação/envio de reposição, estoque da rede |

A RLS (`pode_na_loja`, `eh_matriz`) garante no banco que a equipe de uma filial só enxerga e altera a própria filial.

## Reposição (filial → matriz)

1. Filial pede (`solicitar_estoque`) — status **pendente**.
2. Matriz aprova total/parcial (`enviar_solicitacao`) — sai do estoque da matriz, status **enviada** (em trânsito).
3. Filial confirma o recebimento (`receber_solicitacao`) — entra no estoque da filial, status **recebida**.
   A matriz pode **recusar**; a filial pode **cancelar** enquanto estiver pendente.

Lançamento manual (entrada de fornecedor, perda, saída, ajuste): `movimentar_estoque(p_loja, …)`. Tudo gera histórico em `movimentacoes_estoque`.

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
