"use server";
import { revalidatePath } from "next/cache";
import { exigirEquipe, exigirMatriz, podeNaLoja, type Sessao } from "@/lib/auth";
import { listarLojas } from "@/lib/dados";
import * as demo from "@/lib/demo/store";
import { supabaseServidor } from "@/lib/supabase/server";
import type { StatusPedido } from "@/lib/tipos";

type Resultado = { ok: true; mensagem?: string } | { ok: false; erro: string };
const erro = (e: unknown): Resultado => ({ ok: false, erro: e instanceof Error ? e.message : String(e) });

async function lojaPermitida(s: Sessao, lojaId: string) {
  const loja = (await listarLojas()).find((l) => l.id === lojaId);
  if (!loja || !podeNaLoja(s, loja.id)) throw new Error("Sem permissão nesta filial");
  return loja;
}

function revalidarPaineis() {
  revalidatePath("/admin", "layout");
  revalidatePath("/matriz", "layout");
}

// ---------------------------------------------------------------------
// Estoque (filial ou matriz)
// ---------------------------------------------------------------------
export async function movimentarEstoque(form: FormData): Promise<Resultado> {
  try {
    const s = await exigirEquipe(["admin_filial", "gerente", "estoquista"]);
    const lojaId = String(form.get("loja_id"));
    await lojaPermitida(s, lojaId);
    const tipo = String(form.get("tipo")) as "entrada" | "saida" | "perda" | "ajuste";
    const quantidade = Number(form.get("quantidade"));
    const produto = String(form.get("produto_id"));
    const obs = String(form.get("observacao") ?? "").slice(0, 300) || null;
    if (!["entrada", "perda", "ajuste", "saida"].includes(tipo) || !Number.isInteger(quantidade) || quantidade === 0 || Math.abs(quantidade) > 100000)
      return { ok: false, erro: "Dados inválidos" };

    const sb = await supabaseServidor();
    let saldo: number;
    if (!sb) saldo = demo.como(s.autor, () => demo.movimentar(lojaId, produto, tipo, quantidade, obs));
    else {
      const { data, error } = await sb.rpc("movimentar_estoque", { p_loja: lojaId, p_produto: produto, p_tipo: tipo, p_quantidade: quantidade, p_observacao: obs });
      if (error) return { ok: false, erro: error.message };
      saldo = data as number;
    }
    revalidarPaineis();
    return { ok: true, mensagem: `Registrado. Saldo atual: ${saldo}` };
  } catch (e) {
    return erro(e);
  }
}

export async function definirMinimo(lojaId: string, produtoId: string, minimo: number): Promise<Resultado> {
  try {
    const s = await exigirEquipe(["admin_filial", "gerente", "estoquista"]);
    await lojaPermitida(s, lojaId);
    if (!Number.isInteger(minimo) || minimo < 0 || minimo > 100000) return { ok: false, erro: "Mínimo inválido" };
    const sb = await supabaseServidor();
    if (!sb) demo.definirMinimo(lojaId, produtoId, minimo);
    else {
      const { error } = await sb.from("estoque").update({ minimo }).eq("loja_id", lojaId).eq("produto_id", produtoId);
      if (error) return { ok: false, erro: error.message };
    }
    revalidarPaineis();
    return { ok: true };
  } catch (e) {
    return erro(e);
  }
}

// ---------------------------------------------------------------------
// Reposição: filial -> matriz
// ---------------------------------------------------------------------
export async function solicitarReposicao(lojaId: string, itens: { produto_id: string; quantidade: number }[], observacao: string): Promise<Resultado> {
  try {
    const s = await exigirEquipe(["admin_filial", "gerente", "estoquista"]);
    const loja = await lojaPermitida(s, lojaId);
    if (loja.tipo !== "filial") return { ok: false, erro: "Só filiais solicitam reposição" };
    const validos = itens.filter((i) => Number.isInteger(i.quantidade) && i.quantidade > 0 && i.quantidade <= 10000);
    if (!validos.length) return { ok: false, erro: "Adicione ao menos um produto com quantidade." };
    const obs = observacao.slice(0, 500) || null;
    const sb = await supabaseServidor();
    if (!sb) demo.como(s.autor, () => demo.solicitar(lojaId, validos, obs));
    else {
      const { error } = await sb.rpc("solicitar_estoque", { p_loja: lojaId, p_itens: validos, p_observacao: obs });
      if (error) return { ok: false, erro: error.message };
    }
    revalidarPaineis();
    return { ok: true, mensagem: "Solicitação enviada para a matriz." };
  } catch (e) {
    return erro(e);
  }
}

export async function receberReposicao(id: string): Promise<Resultado> {
  try {
    const s = await exigirEquipe(["admin_filial", "gerente", "estoquista"]);
    const sb = await supabaseServidor();
    if (!sb) {
      const sol = demo.banco().solicitacoes.find((x) => x.id === id);
      if (!sol) return { ok: false, erro: "Solicitação não encontrada" };
      await lojaPermitida(s, sol.loja_id);
      demo.como(s.autor, () => demo.receber(id));
    } else {
      const { error } = await sb.rpc("receber_solicitacao", { p_id: id });
      if (error) return { ok: false, erro: error.message };
    }
    revalidarPaineis();
    return { ok: true, mensagem: "Recebimento confirmado: estoque da filial atualizado." };
  } catch (e) {
    return erro(e);
  }
}

/** Filial cancela a própria solicitação pendente; matriz recusa. */
export async function recusarReposicao(id: string, resposta: string): Promise<Resultado> {
  try {
    const s = await exigirEquipe(["admin_filial", "gerente", "estoquista"]);
    const sb = await supabaseServidor();
    if (!sb) {
      const sol = demo.banco().solicitacoes.find((x) => x.id === id);
      if (!sol) return { ok: false, erro: "Solicitação não encontrada" };
      await lojaPermitida(s, sol.loja_id);
      demo.recusar(id, resposta.slice(0, 500) || null, s.matriz);
    } else {
      const { error } = await sb.rpc("recusar_solicitacao", { p_id: id, p_resposta: resposta.slice(0, 500) });
      if (error) return { ok: false, erro: error.message };
    }
    revalidarPaineis();
    return { ok: true };
  } catch (e) {
    return erro(e);
  }
}

/** Matriz envia a reposição (pode ajustar as quantidades). */
export async function enviarReposicao(id: string, enviadas: Record<string, number>, resposta: string): Promise<Resultado> {
  try {
    const s = await exigirMatriz();
    const sb = await supabaseServidor();
    if (!sb) demo.como(s.autor, () => demo.enviar(id, enviadas, resposta.slice(0, 500) || null));
    else {
      const lista = Object.entries(enviadas).map(([produto_id, quantidade]) => ({ produto_id, quantidade: Math.max(0, Math.floor(quantidade)) }));
      const { error } = await sb.rpc("enviar_solicitacao", { p_id: id, p_enviadas: lista, p_resposta: resposta.slice(0, 500) || null });
      if (error) return { ok: false, erro: error.message };
    }
    revalidarPaineis();
    return { ok: true, mensagem: "Enviado: saiu do estoque da matriz e está em trânsito para a filial." };
  } catch (e) {
    return erro(e);
  }
}

// ---------------------------------------------------------------------
// Pedidos
// ---------------------------------------------------------------------
const PROXIMO: Partial<Record<StatusPedido, StatusPedido>> = { pendente: "confirmado", confirmado: "em_preparo", em_preparo: "pronto", em_rota: "entregue" };

export async function avancarPedido(id: string, atual: StatusPedido, tipoEntrega: "retirada" | "entrega"): Promise<Resultado> {
  try {
    await exigirEquipe(["admin_filial", "gerente", "vendedor"]);
    const novo = atual === "pronto" ? (tipoEntrega === "retirada" ? "entregue" : "em_rota") : PROXIMO[atual];
    if (!novo) return { ok: false, erro: "Status não pode avançar daqui" };
    const sb = await supabaseServidor();
    if (!sb) {
      const p = demo.banco().pedidos.find((x) => x.id === id);
      if (p?.status_pagamento === "aguardando") return { ok: false, erro: "Aguardando o pagamento do cliente" };
      demo.mudarStatus(id, atual, novo);
    } else {
      const { error } = await sb.from("pedidos").update({ status: novo }).eq("id", id).eq("status", atual).neq("status_pagamento", "aguardando");
      if (error) return { ok: false, erro: error.message };
    }
    revalidarPaineis();
    return { ok: true };
  } catch (e) {
    return erro(e);
  }
}

export async function cancelarPedido(id: string): Promise<Resultado> {
  try {
    await exigirEquipe(["admin_filial", "gerente", "vendedor"]);
    const sb = await supabaseServidor();
    if (!sb) {
      const p = demo.banco().pedidos.find((x) => x.id === id);
      if (!p) return { ok: false, erro: "Pedido não encontrado" };
      demo.mudarStatus(id, p.status, "cancelado");
    } else {
      const { error } = await sb.rpc("cancelar_pedido", { p_pedido: id, p_motivo: "Cancelado pelo painel" });
      if (error) return { ok: false, erro: error.message };
    }
    revalidarPaineis();
    return { ok: true };
  } catch (e) {
    return erro(e);
  }
}

// ---------------------------------------------------------------------
// Filiais
// ---------------------------------------------------------------------
const lerLoja = (form: FormData) => {
  const t = (k: string) => String(form.get(k) ?? "").trim();
  const num = (k: string) => (t(k) ? Number(t(k).replace(",", ".")) : NaN);
  return {
    nome: t("nome"),
    whatsapp: t("whatsapp").replace(/\D/g, "") || null,
    chave_pix: t("chave_pix") || null,
    taxa_entrega: num("taxa_entrega"),
    pedido_minimo: num("pedido_minimo"),
    endereco: { logradouro: t("logradouro"), numero: t("numero"), bairro: t("bairro"), cidade: t("cidade"), uf: t("uf").toUpperCase().slice(0, 2), cep: t("cep") },
  };
};

export async function cadastrarFilial(form: FormData): Promise<Resultado> {
  try {
    const s = await exigirMatriz();
    const d = lerLoja(form);
    const slug = String(form.get("slug") ?? "").trim().toLowerCase();
    if (!d.nome || !/^[a-z0-9-]{2,40}$/.test(slug)) return { ok: false, erro: "Informe o nome e um endereço de loja só com letras minúsculas, números e hífen." };
    if (!d.whatsapp || d.whatsapp.length < 12) return { ok: false, erro: "WhatsApp com DDI e DDD, ex.: 5531999990000" };
    if (!(d.taxa_entrega >= 0) || !(d.pedido_minimo >= 0)) return { ok: false, erro: "Taxa de entrega e pedido mínimo precisam ser números." };
    const sb = await supabaseServidor();
    if (!sb) demo.cadastrarLoja({ ...d, slug });
    else {
      const { error } = await sb.from("lojas").insert({ ...d, slug, tipo: "filial", tenant_id: s.tenantId });
      if (error) return { ok: false, erro: error.code === "23505" ? "Já existe uma filial com esse endereço de loja." : error.message };
    }
    revalidarPaineis();
    return { ok: true, mensagem: `Filial criada. Loja online: /f/${slug}` };
  } catch (e) {
    return erro(e);
  }
}

export async function atualizarFilial(form: FormData): Promise<Resultado> {
  try {
    const s = await exigirEquipe(["admin_filial", "gerente"]);
    const lojaId = String(form.get("loja_id"));
    await lojaPermitida(s, lojaId);
    const d = lerLoja(form);
    if (!d.nome || !(d.taxa_entrega >= 0) || !(d.pedido_minimo >= 0)) return { ok: false, erro: "Confira nome, taxa e pedido mínimo." };
    const sb = await supabaseServidor();
    if (!sb) demo.atualizarLoja(lojaId, d);
    else {
      const { error } = await sb.from("lojas").update(d).eq("id", lojaId);
      if (error) return { ok: false, erro: error.message };
    }
    revalidarPaineis();
    return { ok: true, mensagem: "Configurações salvas." };
  } catch (e) {
    return erro(e);
  }
}

export async function alternarFilialAtiva(lojaId: string, ativo: boolean): Promise<Resultado> {
  try {
    await exigirMatriz();
    const sb = await supabaseServidor();
    if (!sb) demo.atualizarLoja(lojaId, { ativo });
    else {
      const { error } = await sb.from("lojas").update({ ativo }).eq("id", lojaId);
      if (error) return { ok: false, erro: error.message };
    }
    revalidarPaineis();
    return { ok: true };
  } catch (e) {
    return erro(e);
  }
}

/** Matriz leva um produto cadastrado por uma filial para o catálogo de todas as filiais. */
export async function incluirProdutoNaRede(produtoId: string): Promise<Resultado> {
  try {
    await exigirMatriz();
    const sb = await supabaseServidor();
    if (!sb) demo.incluirNaRede(produtoId);
    else {
      const { error } = await sb.rpc("incluir_produto_na_rede", { p_produto: produtoId });
      if (error) return { ok: false, erro: error.message };
    }
    revalidarPaineis();
    revalidatePath("/", "layout");
    return { ok: true, mensagem: "Produto incluído no catálogo de todas as filiais." };
  } catch (e) {
    return erro(e);
  }
}

// ---------------------------------------------------------------------
// Promoções
// ---------------------------------------------------------------------
/** Matriz: para todas as filiais ou uma filial. Admin da filial: só a própria filial. */
export async function criarPromocao(form: FormData): Promise<Resultado> {
  try {
    const s = await exigirEquipe(["admin_filial", "gerente"]);
    const escopo = String(form.get("loja_id") ?? "");
    const lojaId = escopo === "rede" ? null : escopo;
    if (lojaId === null && !s.matriz) return { ok: false, erro: "Só a matriz cria promoção para todas as filiais" };
    if (lojaId) await lojaPermitida(s, lojaId);
    const produto = String(form.get("produto_id") ?? "");
    const preco = Number(String(form.get("preco") ?? "").replace(",", "."));
    const quantidade = Number(form.get("quantidade"));
    const fimData = String(form.get("fim") ?? "");
    // fim do dia escolhido, no horário de Brasília
    const fim = /^\d{4}-\d{2}-\d{2}$/.test(fimData) ? new Date(`${fimData}T23:59:59-03:00`).toISOString() : null;
    if (!produto) return { ok: false, erro: "Escolha o produto." };
    if (!(preco > 0)) return { ok: false, erro: "Informe o preço promocional." };
    if (!Number.isInteger(quantidade) || quantidade <= 0) return { ok: false, erro: "Informe quantas unidades entram na promoção." };

    const sb = await supabaseServidor();
    if (!sb) demo.criarPromocao({ produto_id: produto, loja_id: lojaId, preco, quantidade, fim });
    else {
      const { error } = await sb.rpc("criar_promocao", { p_produto: produto, p_loja: lojaId, p_preco: preco, p_quantidade: quantidade, p_fim: fim });
      if (error) return { ok: false, erro: error.message };
    }
    revalidarPaineis();
    revalidatePath("/", "layout");
    return { ok: true, mensagem: `Promoção criada: ${quantidade} unidades a R$ ${preco.toFixed(2).replace(".", ",")}${fim ? ` até ${fimData.split("-").reverse().join("/")}` : ""}.` };
  } catch (e) {
    return erro(e);
  }
}

export async function encerrarPromocao(id: string): Promise<Resultado> {
  try {
    const s = await exigirEquipe(["admin_filial", "gerente"]);
    const sb = await supabaseServidor();
    if (!sb) {
      const p = demo.banco().promocoes.find((x) => x.id === id);
      if (!p) return { ok: false, erro: "Promoção não encontrada" };
      if (!p.loja_id ? !s.matriz : !podeNaLoja(s, p.loja_id)) return { ok: false, erro: "Sem permissão" };
      demo.encerrarPromocao(id);
    } else {
      const { error } = await sb.rpc("encerrar_promocao", { p_id: id });
      if (error) return { ok: false, erro: error.message };
    }
    revalidarPaineis();
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (e) {
    return erro(e);
  }
}
