"use server";
import { exigirEquipe } from "@/lib/auth";
import { supabaseServidor } from "@/lib/supabase/server";

type Resultado = { ok: true } | { ok: false; erro: string };

async function cliente() {
  await exigirEquipe(["entregador", "dono", "gerente"], "/entregador");
  return supabaseServidor();
}

export async function definirDisponivel(disponivel: boolean): Promise<Resultado> {
  const sb = await cliente();
  if (!sb) return { ok: false, erro: "Modo demonstração" };
  const { error } = await sb.rpc("definir_disponibilidade", { p_disponivel: disponivel });
  return error ? { ok: false, erro: error.message } : { ok: true };
}

export async function aceitarEntrega(id: string): Promise<Resultado> {
  const sb = await cliente();
  if (!sb) return { ok: false, erro: "Modo demonstração" };
  const { error } = await sb.rpc("aceitar_entrega", { p_pedido: id });
  return error ? { ok: false, erro: error.message } : { ok: true };
}

export async function concluirEntrega(id: string): Promise<Resultado> {
  const sb = await cliente();
  if (!sb) return { ok: false, erro: "Modo demonstração" };
  const { error } = await sb.rpc("concluir_entrega", { p_pedido: id });
  return error ? { ok: false, erro: error.message } : { ok: true };
}
