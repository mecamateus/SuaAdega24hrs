"use server";
import { revalidatePath } from "next/cache";
import { exigirEquipe } from "@/lib/auth";
import { supabaseServidor } from "@/lib/supabase/server";
import type { StatusPedido } from "@/lib/tipos";

type Resultado = { ok: true } | { ok: false; erro: string };
const DEMO: Resultado = { ok: false, erro: "Modo demonstração: conecte o Supabase para gravar." };

export async function movimentarEstoque(form: FormData): Promise<Resultado> {
  await exigirEquipe(["dono", "gerente", "estoquista"], "/admin/estoque");
  const sb = await supabaseServidor();
  if (!sb) return DEMO;
  const tipo = String(form.get("tipo"));
  const quantidade = Number(form.get("quantidade"));
  if (!["entrada", "perda", "ajuste", "saida"].includes(tipo) || !Number.isInteger(quantidade) || quantidade === 0)
    return { ok: false, erro: "Dados inválidos" };
  const { error } = await sb.rpc("movimentar_estoque", {
    p_produto: String(form.get("produto_id")),
    p_tipo: tipo,
    p_quantidade: quantidade,
    p_observacao: String(form.get("observacao") ?? "") || null,
  });
  if (error) return { ok: false, erro: error.message };
  revalidatePath("/admin/estoque");
  return { ok: true };
}

const PROXIMO: Partial<Record<StatusPedido, StatusPedido>> = {
  pendente: "confirmado",
  confirmado: "em_preparo",
  em_preparo: "pronto",
};

export async function avancarPedido(id: string, atual: StatusPedido, tipoEntrega: "retirada" | "entrega"): Promise<Resultado> {
  await exigirEquipe(["dono", "gerente", "vendedor"], "/admin/pedidos");
  const sb = await supabaseServidor();
  if (!sb) return DEMO;
  // retirada pronta -> entregue no balcão; entrega pronta fica para o entregador
  const novo = atual === "pronto" && tipoEntrega === "retirada" ? "entregue" : PROXIMO[atual];
  if (!novo) return { ok: false, erro: "Status não pode avançar daqui" };
  const { error } = await sb.from("pedidos").update({ status: novo }).eq("id", id).eq("status", atual);
  if (error) return { ok: false, erro: error.message };
  revalidatePath("/admin/pedidos");
  return { ok: true };
}

export async function cancelarPedido(id: string): Promise<Resultado> {
  await exigirEquipe(["dono", "gerente", "vendedor"], "/admin/pedidos");
  const sb = await supabaseServidor();
  if (!sb) return DEMO;
  const { error } = await sb.rpc("cancelar_pedido", { p_pedido: id, p_motivo: "Cancelado pelo painel" });
  if (error) return { ok: false, erro: error.message };
  revalidatePath("/admin/pedidos");
  return { ok: true };
}
