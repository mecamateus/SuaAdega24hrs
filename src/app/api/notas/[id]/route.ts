import { NextResponse } from "next/server";
import { podeNaLoja, sessaoAtual } from "@/lib/auth";
import * as demo from "@/lib/demo/store";
import { supabaseServidor } from "@/lib/supabase/server";

/** Abre a nota fiscal de uma compra — só para a equipe da filial dona da compra e para a matriz. */
export async function GET(req: Request, ctx: RouteContext<"/api/notas/[id]">) {
  const { id } = await ctx.params;
  const s = await sessaoAtual();
  if (!s) return new Response("não autorizado", { status: 401 });

  const sb = await supabaseServidor();
  if (!sb) {
    const compra = demo.banco().compras.find((c) => c.id === id);
    const nota = demo.banco().notas.get(id);
    if (!compra || !nota || !podeNaLoja(s, compra.loja_id)) return new Response("não encontrada", { status: 404 });
    if (nota.url) return NextResponse.redirect(new URL(nota.url, req.url));
    return new Response(new Uint8Array(nota.dados!), { headers: { "content-type": nota.tipo, "cache-control": "private, max-age=300", "content-disposition": "inline" } });
  }

  // RLS: só lê a compra quem pode; o link assinado expira em 5 minutos
  const { data: compra } = await sb.from("compras").select("nota_path").eq("id", id).maybeSingle();
  if (!compra) return new Response("não encontrada", { status: 404 });
  const { data } = await sb.storage.from("notas-fiscais").createSignedUrl(compra.nota_path, 300);
  if (!data?.signedUrl) return new Response("não encontrada", { status: 404 });
  return NextResponse.redirect(data.signedUrl);
}
