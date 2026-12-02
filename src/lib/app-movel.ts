import "server-only";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "./supabase/config";

/**
 * Backend for frontend (BFF) do aplicativo mobile (pasta mobile/).
 * O app fala direto com a API REST do Supabase para tudo que o RLS já protege (catálogo, pedidos da equipe,
 * estoque, produtos). Estas rotas cobrem só o que precisa da chave de servidor: gerar o Pix do pedido,
 * mostrar a situação ao cliente sem login, aprovar o pagamento de demonstração e abrir sessão por perfil.
 */
export const json = (corpo: unknown, status = 200) =>
  Response.json(corpo, { status, headers: { "cache-control": "no-store" } });

export const erro = (mensagem: string, status = 400) => json({ erro: mensagem }, status);

/** Cliente Supabase sem cookies (papel anônimo), para chamadas em nome do app. */
export const supabaseAnonimo = () =>
  createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });

/** Limite simples por IP (memória da instância): protege as rotas públicas de abuso. */
const janelas = new Map<string, number[]>();
export function limitar(req: Request, chave: string, max: number, janelaMs: number) {
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "local";
  const k = `${chave}:${ip}`;
  const agora = Date.now();
  const lista = (janelas.get(k) ?? []).filter((t) => agora - t < janelaMs);
  lista.push(agora);
  janelas.set(k, lista);
  return lista.length > max;
}
