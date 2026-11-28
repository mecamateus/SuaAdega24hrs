"use server";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { exigirEquipe, podeNaLoja, type Sessao } from "@/lib/auth";
import { listarLojas, tenantAtual } from "@/lib/dados";
import * as demo from "@/lib/demo/store";
import { supabaseServico, supabaseServidor } from "@/lib/supabase/server";
import type { PapelEquipe } from "@/lib/tipos";

type Resultado = { ok: true; mensagem: string } | { ok: false; erro: string };

/** Papéis que o admin da filial pode dar; a matriz dá qualquer um */
const PAPEIS_FILIAL: PapelEquipe[] = ["gerente", "vendedor", "estoquista", "entregador"];
const PAPEIS: PapelEquipe[] = ["admin_matriz", "admin_filial", ...PAPEIS_FILIAL];

async function validar(s: Sessao, papel: PapelEquipe, lojaId: string | null) {
  if (!PAPEIS.includes(papel)) throw new Error("Papel inválido");
  if (papel === "admin_matriz" && lojaId) throw new Error("Admin da matriz não fica preso a uma filial");
  if (papel !== "admin_matriz" && !lojaId) throw new Error("Escolha a filial");
  if (!s.matriz) {
    if (!lojaId || !podeNaLoja(s, lojaId)) throw new Error("Sem permissão nesta filial");
    if (!PAPEIS_FILIAL.includes(papel)) throw new Error("Só a matriz cadastra administradores");
  }
  if (lojaId && !(await listarLojas()).some((l) => l.id === lojaId && l.tipo === "filial")) throw new Error("Filial inválida");
}

/** Cadastra o funcionário e manda o convite por e-mail (ele cria a própria senha). */
export async function convidarFuncionario(form: FormData): Promise<Resultado> {
  try {
    const s = await exigirEquipe(["admin_filial"]);
    const nome = String(form.get("nome") ?? "").trim();
    const email = String(form.get("email") ?? "").trim().toLowerCase();
    const papel = String(form.get("papel")) as PapelEquipe;
    const lojaId = String(form.get("loja_id") ?? "") || null;
    if (nome.length < 2) return { ok: false, erro: "Informe o nome." };
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, erro: "E-mail inválido." };
    await validar(s, papel, papel === "admin_matriz" ? null : lojaId);

    const sb = await supabaseServidor();
    if (!sb) {
      demo.convidar({ nome, email, papel, loja_id: papel === "admin_matriz" ? null : lojaId });
      revalidatePath("/matriz/equipe");
      revalidatePath("/admin/equipe");
      return { ok: true, mensagem: `Convite registrado para ${email} (na demonstração nenhum e-mail é enviado).` };
    }
    const svc = supabaseServico();
    if (!svc) return { ok: false, erro: "Configure a chave secreta do Supabase no servidor." };
    const h = await headers();
    const origem = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;
    const { data, error } = await svc.auth.admin.inviteUserByEmail(email, { redirectTo: `${origem}/definir-senha`, data: { nome } });
    if (error) return { ok: false, erro: /already|registered|exists/i.test(error.message) ? "Esse e-mail já tem conta." : error.message };
    const tenant = (await tenantAtual())!;
    const ins = await svc.from("membros").insert({ user_id: data.user.id, tenant_id: tenant.id, nome, email, papel, loja_id: papel === "admin_matriz" ? null : lojaId, ativo: true });
    if (ins.error) return { ok: false, erro: ins.error.message };
    revalidatePath("/matriz/equipe");
    revalidatePath("/admin/equipe");
    return { ok: true, mensagem: `Convite enviado para ${email}. A pessoa cria a senha pelo link do e-mail.` };
  } catch (e) {
    return { ok: false, erro: e instanceof Error ? e.message : String(e) };
  }
}

/** Muda papel/filial ou desativa (desativado não entra mais, mas o histórico fica) */
export async function atualizarFuncionario(userId: string, d: { papel?: PapelEquipe; loja_id?: string | null; ativo?: boolean }): Promise<Resultado> {
  try {
    const s = await exigirEquipe(["admin_filial"]);
    if (userId === s.userId || userId === `u-${s.autor}`) return { ok: false, erro: "Você não pode alterar o próprio acesso." };
    const sb = await supabaseServidor();
    const atual = sb
      ? (await supabaseServico()!.from("membros").select("papel, loja_id").eq("user_id", userId).single()).data
      : demo.banco().membros.find((m) => m.user_id === userId);
    if (!atual) return { ok: false, erro: "Funcionário não encontrado" };
    if (!s.matriz && (!atual.loja_id || !podeNaLoja(s, atual.loja_id) || !PAPEIS_FILIAL.includes(atual.papel as PapelEquipe)))
      return { ok: false, erro: "Sem permissão sobre este funcionário" };
    const papel = d.papel ?? (atual.papel as PapelEquipe);
    const loja = d.loja_id !== undefined ? d.loja_id : atual.loja_id;
    await validar(s, papel, papel === "admin_matriz" ? null : loja);
    const novo = { ...d, ...(d.papel === "admin_matriz" ? { loja_id: null } : {}) };

    if (!sb) demo.atualizarMembro(userId, novo);
    else {
      const { error } = await supabaseServico()!.from("membros").update(novo).eq("user_id", userId);
      if (error) return { ok: false, erro: error.message };
    }
    revalidatePath("/matriz/equipe");
    revalidatePath("/admin/equipe");
    return { ok: true, mensagem: "Acesso atualizado." };
  } catch (e) {
    return { ok: false, erro: e instanceof Error ? e.message : String(e) };
  }
}
