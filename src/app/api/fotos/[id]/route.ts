import * as demo from "@/lib/demo/store";

/** Foto de produto enviada na demonstração (com Supabase, as fotos ficam no Storage público) */
export async function GET(_req: Request, ctx: RouteContext<"/api/fotos/[id]">) {
  const { id } = await ctx.params;
  const f = demo.banco().fotos.get(id);
  if (!f) return new Response("não encontrada", { status: 404 });
  return new Response(new Uint8Array(f.dados), { headers: { "content-type": f.tipo, "cache-control": "public, max-age=31536000, immutable" } });
}
