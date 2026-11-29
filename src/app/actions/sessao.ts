"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { COOKIE_DEMO, COOKIE_PAINEL_LOJA, sessaoAtual } from "@/lib/auth";
import { COOKIE_LOJA } from "@/lib/catalogo";
import { listarLojas } from "@/lib/dados";
import { garantirEquipeExemplo, garantirNotasExemplo, tokenDoPerfil } from "@/lib/apresentacao";
import * as demo from "@/lib/demo/store";
import { modoApresentacao, supabaseServico, supabaseServidor } from "@/lib/supabase/server";

const ANO = 60 * 60 * 24 * 365;

/**
 * Entrar por perfil (admin da matriz ou de uma filial):
 *  - sem Supabase: sessão de demonstração em cookie;
 *  - com Supabase em modo apresentação: usuário de demonstração de verdade, sessão aberta por link gerado no servidor.
 */
export async function entrarDemo(perfil: string, volta: string) {
  const sb = await supabaseServidor();
  if (sb && !modoApresentacao()) redirect("/login");
  const lojas = await listarLojas();
  const valido = perfil === "matriz" || lojas.some((l) => l.tipo === "filial" && `filial:${l.slug}` === perfil);
  if (!valido) redirect("/login");
  if (sb) {
    const token = await tokenDoPerfil(perfil);
    const { error } = await sb.auth.verifyOtp({ type: "magiclink", token_hash: token });
    if (error) redirect("/login?erro=apresentacao");
    // notas e equipe de exemplo só interessam aos painéis; o caixa abre direto, sem esperar por elas
    if (volta !== "/pdv") await Promise.all([garantirNotasExemplo().catch(() => {}), garantirEquipeExemplo().catch(() => {})]);
  } else {
    (await cookies()).set(COOKIE_DEMO, perfil, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 12 });
  }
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

/** Apresentação: volta o estoque ao inicial e recria 7 dias de pedidos, compras, perdas e reposições. */
export async function recriarDadosExemplo() {
  const s = await sessaoAtual();
  if (!s?.matriz) redirect("/login");
  if (s.demo) {
    demo.reiniciar();
  } else {
    const svc = supabaseServico();
    if (!modoApresentacao() || !svc) redirect("/matriz");
    await svc.rpc("demo_reiniciar");
    await garantirNotasExemplo().catch(() => {});
  }
  redirect("/matriz");
}
