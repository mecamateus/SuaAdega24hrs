import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { supabaseServidor } from "./supabase/server";
import { TENANT_SLUG } from "./supabase/config";
import { banco } from "./demo/store";
import type { Loja } from "./tipos";

export type Papel = "admin_matriz" | "admin_filial" | "dono" | "gerente" | "estoquista" | "vendedor" | "entregador";

export interface Sessao {
  demo: boolean;
  userId: string | null;
  nome: string;
  papel: Papel;
  tenantId: string | null;
  /** filial a que o usuário pertence; null = acesso à empresa toda (matriz) */
  lojaId: string | null;
  /** admin da matriz: vê e opera todas as filiais */
  matriz: boolean;
  /** identifica o autor das ações (id do usuário; na demonstração, o perfil escolhido) */
  autor: string;
}

export const COOKIE_DEMO = "sa24_demo";
export const COOKIE_PAINEL_LOJA = "sa24_painel_loja";

const PAPEIS_MATRIZ: Papel[] = ["admin_matriz", "dono"];

/** Sessão da equipe, ou null se ninguém entrou. Na demonstração, o perfil vem da escolha feita em /login. */
export async function sessaoAtual(): Promise<Sessao | null> {
  const sb = await supabaseServidor();
  if (!sb) {
    const v = (await cookies()).get(COOKIE_DEMO)?.value;
    if (!v) return null;
    if (v === "matriz") return { demo: true, userId: null, nome: "Diretoria (demo)", papel: "admin_matriz", tenantId: null, lojaId: null, matriz: true, autor: "matriz" };
    const slug = v.replace(/^filial:/, "");
    const loja = banco().lojas.find((l) => l.slug === slug && l.tipo === "filial");
    if (!loja) return null;
    return { demo: true, userId: null, nome: `Gerente ${loja.nome.replace("Filial ", "")} (demo)`, papel: "admin_filial", tenantId: null, lojaId: loja.id, matriz: false, autor: `filial:${loja.slug}` };
  }

  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) return null;
  const { data: m } = await sb
    .from("membros")
    .select("nome, papel, tenant_id, loja_id, tenants!inner(slug)")
    .eq("user_id", user.id)
    .eq("ativo", true)
    .eq("tenants.slug", TENANT_SLUG)
    .maybeSingle();
  if (!m) return null;
  const papel = m.papel as Papel;
  return {
    demo: false,
    userId: user.id,
    nome: m.nome,
    papel,
    tenantId: m.tenant_id,
    lojaId: m.loja_id,
    matriz: PAPEIS_MATRIZ.includes(papel) && !m.loja_id,
    autor: user.id,
  };
}

/** Garante que quem acessa é da equipe com um dos papéis aceitos (admin da matriz sempre passa). */
export async function exigirEquipe(aceitos: Papel[], destino = "/admin"): Promise<Sessao> {
  const s = await sessaoAtual();
  if (!s) redirect(`/login?volta=${encodeURIComponent(destino)}`);
  if (!s.matriz && !aceitos.includes(s.papel)) redirect("/login?erro=sem-permissao");
  return s;
}

export async function exigirMatriz(destino = "/matriz"): Promise<Sessao> {
  const s = await sessaoAtual();
  if (!s) redirect(`/login?volta=${encodeURIComponent(destino)}`);
  if (!s.matriz) redirect("/admin");
  return s;
}

/**
 * Painel da filial: o admin da filial cai direto na sua filial;
 * o admin da matriz escolhe qual filial está gerenciando (cookie).
 */
export async function exigirPainelFilial(lojas: Loja[], destino = "/admin"): Promise<{ sessao: Sessao; loja: Loja }> {
  const sessao = await exigirEquipe(["admin_filial", "gerente", "estoquista", "vendedor"], destino);
  const filiais = lojas.filter((l) => l.tipo === "filial");
  let loja: Loja | undefined;
  if (sessao.lojaId) loja = lojas.find((l) => l.id === sessao.lojaId);
  else {
    const escolhida = (await cookies()).get(COOKIE_PAINEL_LOJA)?.value;
    loja = filiais.find((l) => l.slug === escolhida) ?? filiais[0];
  }
  if (!loja) redirect("/login?erro=sem-permissao");
  return { sessao, loja };
}

/** Permite a ação na loja? (as funções SQL conferem de novo; isto serve à demonstração e a mensagens melhores) */
export function podeNaLoja(s: Sessao, lojaId: string) {
  return s.matriz || s.lojaId === lojaId;
}
