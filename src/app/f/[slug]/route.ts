import { NextResponse } from "next/server";
import { COOKIE_LOJA } from "@/lib/catalogo";
import { listarLojas } from "@/lib/dados";

/** Link da loja online de cada filial: /f/<slug> fixa a filial e abre a vitrine dela. */
export async function GET(req: Request, ctx: RouteContext<"/f/[slug]">) {
  const { slug } = await ctx.params;
  const loja = (await listarLojas()).find((l) => l.slug === slug && l.tipo === "filial" && l.ativo);
  const res = NextResponse.redirect(new URL("/", req.url));
  if (loja) res.cookies.set(COOKIE_LOJA, loja.slug, { sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 365 });
  return res;
}
