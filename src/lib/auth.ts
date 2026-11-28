import "server-only";
import { redirect } from "next/navigation";
import { supabaseServidor } from "./supabase/server";
import { TENANT_SLUG } from "./supabase/config";

export type Papel = "dono" | "gerente" | "estoquista" | "vendedor" | "entregador";

export interface Sessao {
  demo: boolean;
  userId: string | null;
  nome: string;
  papel: Papel;
  tenantId: string | null;
}

/** Garante que quem acessa é da equipe da adega com um dos papéis aceitos. Em modo demo, libera como "dono". */
export async function exigirEquipe(aceitos: Papel[], destino = "/admin"): Promise<Sessao> {
  const sb = await supabaseServidor();
  if (!sb) return { demo: true, userId: null, nome: "Demonstração", papel: "dono", tenantId: null };

  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) redirect(`/login?volta=${encodeURIComponent(destino)}`);

  const { data: m } = await sb
    .from("membros")
    .select("nome, papel, tenant_id, tenants!inner(slug)")
    .eq("user_id", user.id)
    .eq("ativo", true)
    .eq("tenants.slug", TENANT_SLUG)
    .maybeSingle();

  if (!m || !aceitos.includes(m.papel as Papel)) redirect("/login?erro=sem-permissao");
  return { demo: false, userId: user.id, nome: m.nome, papel: m.papel as Papel, tenantId: m.tenant_id };
}
