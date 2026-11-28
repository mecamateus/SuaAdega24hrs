"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { COOKIE_DEMO, COOKIE_PAINEL_LOJA, sessaoAtual } from "@/lib/auth";
import { COOKIE_LOJA } from "@/lib/catalogo";
import { listarLojas } from "@/lib/dados";
import { supabaseServidor } from "@/lib/supabase/server";

const ANO = 60 * 60 * 24 * 365;

/** Demonstração: entra como admin da matriz ou de uma filial (sem Supabase não há login de verdade). */
export async function entrarDemo(perfil: string, volta: string) {
  if (await supabaseServidor()) redirect("/login");
  const lojas = await listarLojas();
  const valido = perfil === "matriz" || lojas.some((l) => l.tipo === "filial" && `filial:${l.slug}` === perfil);
  if (!valido) redirect("/login");
  (await cookies()).set(COOKIE_DEMO, perfil, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 12 });
  const destino = volta.startsWith("/") && !volta.startsWith("//") ? volta : perfil === "matriz" ? "/matriz" : "/admin";
  redirect(perfil !== "matriz" && destino.startsWith("/matriz") ? "/admin" : destino);
}

export async function sair() {
  const sb = await supabaseServidor();
  if (sb) await sb.auth.signOut();
  const c = await cookies();
  c.delete(COOKIE_DEMO);
  c.delete(COOKIE_PAINEL_LOJA);
  redirect("/login");
}

/** Admin da matriz escolhe qual filial está gerenciando no painel da filial. */
export async function escolherLojaPainel(slug: string, destino = "/admin") {
  const s = await sessaoAtual();
  if (!s?.matriz) redirect("/admin");
  if ((await listarLojas()).some((l) => l.slug === slug && l.tipo === "filial"))
    (await cookies()).set(COOKIE_PAINEL_LOJA, slug, { httpOnly: true, sameSite: "lax", path: "/", maxAge: ANO });
  redirect(destino);
}

/** Cliente troca a filial onde está comprando. */
export async function escolherFilial(slug: string) {
  if ((await listarLojas()).some((l) => l.slug === slug && l.tipo === "filial" && l.ativo))
    (await cookies()).set(COOKIE_LOJA, slug, { sameSite: "lax", path: "/", maxAge: ANO });
  redirect("/");
}
