import { listarLojas, pedidoPorId } from "@/lib/dados";
import { erro, json } from "@/lib/app-movel";

/** GET /api/app/pedidos/:id — situação do pedido para o cliente acompanhar (sem login; o id não é adivinhável). */
export async function GET(_req: Request, ctx: RouteContext<"/api/app/pedidos/[id]">) {
  const { id } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return erro("Pedido inválido", 404);
  const p = await pedidoPorId(id);
  if (!p) return erro("Pedido não encontrado", 404);
  const loja = (await listarLojas()).find((l) => l.id === p.loja_id);
  // sem nome, telefone nem endereço do cliente: só o que a tela de acompanhamento precisa
  return json({
    id: p.id,
    numero: p.numero,
    status: p.status,
    status_pagamento: p.status_pagamento,
    forma_pagamento: p.forma_pagamento,
    tipo_entrega: p.tipo_entrega,
    subtotal: p.subtotal,
    taxa_entrega: p.taxa_entrega,
    total: p.total,
    pix_copia_cola: p.pix_copia_cola,
    expira_em: p.expira_em,
    created_at: p.created_at,
    itens: p.itens.map((i) => ({ nome: i.nome, quantidade: i.quantidade, preco_unitario: i.preco_unitario, gelada: i.gelada })),
    loja: loja ? { nome: loja.nome, whatsapp: loja.whatsapp } : null,
  });
}
