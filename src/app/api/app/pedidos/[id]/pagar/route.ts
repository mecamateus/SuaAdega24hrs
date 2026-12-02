import { pedidoPorId } from "@/lib/dados";
import { pagamentoSimulado } from "@/lib/pagamentos";
import { supabaseServico } from "@/lib/supabase/server";
import { erro, json, limitar } from "@/lib/app-movel";

/**
 * POST /api/app/pedidos/:id/pagar — aprovação do pagamento na DEMONSTRAÇÃO (gateway simulado).
 * Com gateway real configurado, quem confirma é o webhook (/api/pagamentos/webhook) e esta rota recusa.
 */
export async function POST(req: Request, ctx: RouteContext<"/api/app/pedidos/[id]/pagar">) {
  if (!pagamentoSimulado()) return erro("Pagamento confirmado apenas pelo gateway.", 403);
  if (limitar(req, "pagar", 30, 10 * 60_000)) return erro("Muitas tentativas.", 429);
  const { id } = await ctx.params;
  const p = /^[0-9a-f-]{36}$/i.test(id) ? await pedidoPorId(id) : null;
  if (!p) return erro("Pedido não encontrado", 404);
  if (p.status_pagamento !== "aguardando") return json({ ok: true, status_pagamento: p.status_pagamento });
  const svc = supabaseServico();
  if (!svc) return erro("Servidor sem chave de serviço", 503);
  const { error } = await svc.rpc("registrar_pagamento", { p_pedido: id, p_gateway: "simulado", p_gateway_id: `sim-${id}`, p_aprovado: true });
  return error ? erro(error.message, 422) : json({ ok: true, status_pagamento: "pago" });
}
