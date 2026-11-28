import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { SUPABASE_ANON_KEY, SUPABASE_URL, supabaseConfigurado } from "./config";

/** Cliente Supabase para Server Components, Server Actions e Route Handlers. null em modo demo. */
export async function supabaseServidor() {
  if (!supabaseConfigurado()) return null;
  const store = await cookies();
  return createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (lista) => {
        try {
          lista.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // chamado de um Server Component: o proxy.ts renova a sessão
        }
      },
    },
  });
}

/**
 * Cliente com a service role (ignora a RLS). SÓ no servidor, para o que o cliente anônimo não pode:
 * mostrar o pedido recém-criado a quem fez a compra e registrar o retorno do gateway de pagamento.
 */
export function supabaseServico() {
  const chave = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || "").replace(/\s+/g, "");
  if (!supabaseConfigurado() || !chave) return null;
  return createClient(SUPABASE_URL, chave, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
}

/**
 * Ambiente de APRESENTAÇÃO com banco de verdade: login por perfil (sem senha) e botão de recriar os dados de exemplo.
 * Ligado só com DEMO_APRESENTACAO=1 — nunca no deploy de um cliente.
 */
export const modoApresentacao = () => process.env.DEMO_APRESENTACAO === "1" && !!supabaseServico();
