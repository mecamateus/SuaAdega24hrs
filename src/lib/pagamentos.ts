import "server-only";
import { pixCopiaECola } from "./pix";
import type { Loja, Pedido } from "./tipos";

/**
 * Pagamentos online (Pix, cartão de crédito, NuPay).
 *
 * PAGAMENTO_GATEWAY define o provedor:
 *   - (vazio) / "simulado": demonstração e homologação. Pix gerado com a chave da filial
 *     (BR Code estático válido) e aprovação por botão na tela do pedido.
 *   - provedor real (ex.: EBANX, Pagar.me, Mercado Pago): cria a cobrança na API do provedor
 *     e a confirmação chega pelo webhook /api/pagamentos/webhook → função registrar_pagamento.
 *
 * Dados de cartão NUNCA passam por este servidor: em produção o formulário usa o SDK do provedor,
 * que devolve só um token.
 */
export const GATEWAY = process.env.PAGAMENTO_GATEWAY || "simulado";
export const pagamentoSimulado = () => GATEWAY === "simulado";

export interface InicioPagamento {
  gateway: string;
  gateway_id: string | null;
  pix_copia_cola: string | null;
}

export async function iniciarPagamento(pedido: Pedido, loja: Loja): Promise<InicioPagamento> {
  if (pagamentoSimulado()) {
    const pix =
      pedido.forma_pagamento === "pix"
        ? pixCopiaECola({
            chave: loja.chave_pix || "pagamentos@suaadega24hrs.com.br",
            valor: pedido.total,
            nome: `SuaAdega24hrs ${loja.nome.replace("Filial ", "")}`,
            cidade: loja.endereco.cidade || "Belo Horizonte",
            txid: `SA24P${pedido.numero}`,
          })
        : null;
    return { gateway: "simulado", gateway_id: null, pix_copia_cola: pix };
  }
  throw new Error(`Gateway "${GATEWAY}" ainda não implementado — veja docs/06-matriz-filiais-pagamentos.md`);
}
