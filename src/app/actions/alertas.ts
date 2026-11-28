"use server";
import { sessaoAtual } from "@/lib/auth";
import * as demo from "@/lib/demo/store";
import { supabaseServidor } from "@/lib/supabase/server";

/** Marca como vistos os alertas do painel para o usuário logado (vale em qualquer aparelho) */
export async function marcarAlertasVistos(escopo: string) {
  const s = await sessaoAtual();
  if (!s || !/^(matriz|loja-[a-z0-9-]{2,40})$/.test(escopo)) return;
  const agora = new Date().toISOString();
  const sb = await supabaseServidor();
  if (!sb) {
    demo.banco().vistos.set(`${s.autor}|${escopo}`, agora);
    return;
  }
  await sb.from("alertas_vistos").upsert({ user_id: s.userId, escopo, visto_em: agora }, { onConflict: "user_id,escopo" });
}
