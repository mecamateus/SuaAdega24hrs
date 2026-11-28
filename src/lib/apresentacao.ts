import "server-only";
import { headers } from "next/headers";
import { supabaseServico } from "./supabase/server";
import { TENANT_SLUG } from "./supabase/config";

/**
 * Prepara o ambiente de apresentação no Supabase: usuários de demonstração (sem senha — entram por link
 * gerado no servidor), vínculo com a matriz/filial e a nota fiscal de exemplo no Storage.
 * Só roda com DEMO_APRESENTACAO=1 e a service role configurada.
 */
export const emailDemo = (perfil: string) => `${perfil.replace("filial:", "")}@demo.suaadega24hrs.app`;

async function origem() {
  const h = await headers();
  return `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;
}

/** Envia o cupom de exemplo para a pasta de cada filial (as compras de exemplo apontam para ele) */
export async function garantirNotasExemplo() {
  const svc = supabaseServico();
  if (!svc) return;
  const { data: t } = await svc.from("tenants").select("id").eq("slug", TENANT_SLUG).single();
  const { data: lojas } = await svc.from("lojas").select("id").eq("tenant_id", t!.id).eq("tipo", "filial");
  const png = Buffer.from(await (await fetch(`${await origem()}/demo/cupom-exemplo.png`)).arrayBuffer());
  await Promise.all(
    (lojas ?? []).map((l) => svc.storage.from("notas-fiscais").upload(`${t!.id}/${l.id}/exemplo-cupom.png`, png, { contentType: "image/png", upsert: true }))
  );
}

/** Garante o usuário do perfil e devolve o token para abrir a sessão */
export async function tokenDoPerfil(perfil: string): Promise<string> {
  const svc = supabaseServico();
  if (!svc) throw new Error("Service role não configurada");
  const { data: t, error: e } = await svc.from("tenants").select("id").eq("slug", TENANT_SLUG).single();
  // não repassa e.message: pode conter a chave
  if (!t) throw new Error(`Empresa não encontrada (${e?.code ?? "sem dados"}) — confira SUPABASE_SECRET_KEY`);

  let lojaId: string | null = null;
  let nome = "Diretoria (apresentação)";
  if (perfil !== "matriz") {
    const { data: l } = await svc.from("lojas").select("id, nome").eq("tenant_id", t.id).eq("slug", perfil.replace("filial:", "")).eq("tipo", "filial").single();
    if (!l) throw new Error("Filial não encontrada");
    lojaId = l.id;
    nome = `Gerente ${l.nome.replace("Filial ", "")} (apresentação)`;
  }

  const email = emailDemo(perfil);
  const criado = await svc.auth.admin.createUser({ email, email_confirm: true, user_metadata: { nome } });
  if (criado.error && !/already|registered|exists/i.test(criado.error.message)) throw criado.error;

  const link = await svc.auth.admin.generateLink({ type: "magiclink", email });
  if (link.error) throw link.error;
  const userId = link.data.user.id;

  await svc.from("membros").upsert(
    { user_id: userId, tenant_id: t.id, papel: perfil === "matriz" ? "admin_matriz" : "admin_filial", nome, email, loja_id: lojaId, ativo: true },
    { onConflict: "user_id,tenant_id" }
  );
  return link.data.properties.hashed_token;
}

/** Equipe de exemplo (contas sem senha, só para aparecer no painel; não recebem e-mail) */
const EXEMPLO: { nome: string; usuario: string; papel: string; loja: string }[] = [
  { nome: "Renata Alves", usuario: "renata", papel: "admin_filial", loja: "savassi" },
  { nome: "Lucas Prado", usuario: "lucas", papel: "vendedor", loja: "savassi" },
  { nome: "Tiago Moura", usuario: "tiago", papel: "estoquista", loja: "savassi" },
  { nome: "Paula Reis", usuario: "paula", papel: "admin_filial", loja: "pampulha" },
  { nome: "Igor Santos", usuario: "igor", papel: "entregador", loja: "pampulha" },
  { nome: "Marcos Lima", usuario: "marcos", papel: "admin_filial", loja: "centro" },
  { nome: "Bia Costa", usuario: "bia", papel: "vendedor", loja: "centro" },
];

export async function garantirEquipeExemplo() {
  const svc = supabaseServico();
  if (!svc) return;
  const { data: t } = await svc.from("tenants").select("id").eq("slug", TENANT_SLUG).single();
  if (!t) return;
  const { count } = await svc.from("membros").select("user_id", { count: "exact", head: true }).eq("tenant_id", t.id);
  if ((count ?? 0) >= EXEMPLO.length) return;
  const { data: lojas } = await svc.from("lojas").select("id, slug").eq("tenant_id", t.id);
  for (const e of EXEMPLO) {
    const email = `${e.usuario}@demo.suaadega24hrs.app`;
    const r = await svc.auth.admin.createUser({ email, email_confirm: true, user_metadata: { nome: e.nome } });
    let id = r.data.user?.id;
    if (!id) {
      const l = await svc.auth.admin.generateLink({ type: "magiclink", email });
      id = l.data.user?.id;
    }
    const loja = lojas?.find((x) => x.slug === e.loja)?.id;
    if (id && loja) await svc.from("membros").upsert({ user_id: id, tenant_id: t.id, nome: e.nome, email, papel: e.papel, loja_id: loja, ativo: true }, { onConflict: "user_id,tenant_id" });
  }
}
