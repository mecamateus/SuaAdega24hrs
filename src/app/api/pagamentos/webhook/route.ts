import { timingSafeEqual } from "node:crypto";
import { supabaseServico } from "@/lib/supabase/server";

/**
 * Retorno do gateway de pagamento → confirma ou recusa o pedido (função SQL registrar_pagamento,
 * idempotente: o gateway pode repetir a notificação).
 *
 * Formato genérico: { pedido_id, gateway_id, aprovado } com o cabeçalho x-webhook-secret.
 * Ao escolher o provedor, troque a validação pela assinatura dele (cada um assina de um jeito)
 * e consulte o pagamento na API do provedor antes de confiar no corpo.
 */
export async function POST(req: Request) {
  const segredo = process.env.PAGAMENTO_WEBHOOK_SECRET ?? "";
  const recebido = req.headers.get("x-webhook-secret") ?? "";
  if (!segredo || recebido.length !== segredo.length || !timingSafeEqual(Buffer.from(recebido), Buffer.from(segredo)))
    return new Response("não autorizado", { status: 401 });

  const svc = supabaseServico();
  if (!svc) return new Response("Supabase não configurado", { status: 503 });

  const corpo = (await req.json().catch(() => null)) as { pedido_id?: string; gateway_id?: string; aprovado?: boolean } | null;
  if (!corpo?.pedido_id || typeof corpo.aprovado !== "boolean") return new Response("corpo inválido", { status: 400 });

  const { error } = await svc.rpc("registrar_pagamento", {
    p_pedido: corpo.pedido_id,
    p_gateway: process.env.PAGAMENTO_GATEWAY ?? "gateway",
    p_gateway_id: corpo.gateway_id ?? null,
    p_aprovado: corpo.aprovado,
  });
  if (error) return new Response(error.message, { status: 422 });
  return Response.json({ ok: true });
}
