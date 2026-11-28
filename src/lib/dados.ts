import "server-only";
import { cache } from "react";
import { supabaseServico, supabaseServidor } from "./supabase/server";
import { TENANT_SLUG } from "./supabase/config";
import * as demo from "./demo/store";
import type { Compra, Endereco, Loja, Membro, Pedido, Produto, Promocao, PromocaoVigente, Solicitacao, StatusPedido, TipoNota } from "./tipos";

/**
 * Acesso a dados das áreas administrativas e da loja.
 * Com Supabase configurado lê do banco (a RLS decide o que cada usuário enxerga);
 * sem ele, usa o banco em memória da demonstração.
 */

const n = (v: unknown) => (v == null ? 0 : Number(v));

function lojaDoBanco(l: Record<string, unknown>, taxaPadrao: number, minimoPadrao: number): Loja {
  return {
    id: l.id as string,
    slug: l.slug as string,
    nome: l.nome as string,
    tipo: l.tipo as Loja["tipo"],
    whatsapp: (l.whatsapp as string) ?? null,
    chave_pix: (l.chave_pix as string) ?? null,
    taxa_entrega: l.taxa_entrega == null ? taxaPadrao : n(l.taxa_entrega),
    pedido_minimo: l.pedido_minimo == null ? minimoPadrao : n(l.pedido_minimo),
    endereco: (l.endereco as Endereco) ?? {},
    ativo: l.ativo as boolean,
  };
}

export const tenantAtual = cache(async () => {
  const sb = await supabaseServidor();
  if (!sb) return null;
  const { data } = await sb.from("tenants").select("id, nome, taxa_entrega, pedido_minimo").eq("slug", TENANT_SLUG).single();
  if (!data) throw new Error(`Empresa "${TENANT_SLUG}" não encontrada no Supabase`);
  return data;
});

export const listarLojas = cache(async (): Promise<Loja[]> => {
  const sb = await supabaseServidor();
  if (!sb) return demo.banco().lojas.map((l) => ({ ...l }));
  const t = (await tenantAtual())!;
  const { data } = await sb.from("lojas").select("*").eq("tenant_id", t.id).order("tipo").order("nome");
  return (data ?? []).map((l) => lojaDoBanco(l, n(t.taxa_entrega), n(t.pedido_minimo)));
});

/**
 * Produtos ativos com o saldo de UMA loja. Inclui os exclusivos daquela filial;
 * `todos` traz também os exclusivos das outras filiais (visão da matriz).
 */
export const produtosDaLoja = cache(async (lojaId: string, todos = false): Promise<Produto[]> => {
  const sb = await supabaseServidor();
  if (!sb) return demo.produtosDaLoja(lojaId, todos);
  const t = (await tenantAtual())!;
  const [{ data: produtos }, { data: saldos }, { data: promos }] = await Promise.all([
    sb
      .from("produtos")
      .select("id, slug, nome, sku, marca, ean, categoria_id, volume_ml, teor_alcoolico, embalagem, vende_gelada, retornavel, preco, preco_promocional, imagem_url, imagem_credito, imagem_credito_url, destaque, loja_exclusiva_id")
      .eq("tenant_id", t.id)
      .eq("ativo", true)
      .or(todos ? "id.not.is.null" : `loja_exclusiva_id.is.null,loja_exclusiva_id.eq.${lojaId}`)
      .order("nome"),
    sb.from("estoque").select("produto_id, quantidade, minimo").eq("loja_id", lojaId),
    sb.from("promocoes_vigentes").select("id, produto_id, escopo_loja_id, preco, quantidade, restantes, fim").eq("loja_id", lojaId),
  ]);
  const saldo = new Map((saldos ?? []).map((s) => [s.produto_id as string, s]));
  const promo = new Map(
    (promos ?? []).map((p) => [
      p.produto_id as string,
      { id: p.id, preco: n(p.preco), quantidade: p.quantidade, restantes: p.restantes, fim: p.fim, loja_id: p.escopo_loja_id } as PromocaoVigente,
    ])
  );
  return (produtos ?? []).map((p) => ({
    ...p,
    preco: n(p.preco),
    promocao: promo.get(p.id) ?? null,
    preco_promocional: promo.get(p.id)?.preco ?? null,
    teor_alcoolico: p.teor_alcoolico == null ? null : n(p.teor_alcoolico),
    estoque: saldo.get(p.id)?.quantidade ?? 0,
    estoque_minimo: saldo.get(p.id)?.minimo ?? 0,
  }));
});

/** Saldo de todas as lojas: Map<produto, Map<loja, quantidade>> (painel da matriz) */
export async function saldosPorLoja(): Promise<Map<string, Map<string, { q: number; min: number }>>> {
  const sb = await supabaseServidor();
  const out = new Map<string, Map<string, { q: number; min: number }>>();
  if (!sb) {
    for (const [loja, m] of demo.banco().estoque)
      for (const [prod, s] of m) {
        if (!out.has(prod)) out.set(prod, new Map());
        out.get(prod)!.set(loja, { q: s.q, min: s.min });
      }
    return out;
  }
  const t = (await tenantAtual())!;
  const { data } = await sb.from("estoque").select("loja_id, produto_id, quantidade, minimo").eq("tenant_id", t.id);
  for (const s of data ?? []) {
    if (!out.has(s.produto_id)) out.set(s.produto_id, new Map());
    out.get(s.produto_id)!.set(s.loja_id, { q: s.quantidade, min: s.minimo });
  }
  return out;
}

const COLUNAS_PEDIDO =
  "id, numero, loja_id, canal, status, status_pagamento, forma_pagamento, tipo_entrega, cliente_nome, cliente_telefone, endereco_entrega, troco_para, subtotal, taxa_entrega, total, observacao, pix_copia_cola, created_at, pago_em, expira_em, itens_pedido(produto_id, nome, preco_unitario, quantidade, gelada, promocao_id)";

function pedidoDoBanco(p: Record<string, unknown>): Pedido {
  const itens = (p.itens_pedido as Record<string, unknown>[]) ?? [];
  return {
    ...(p as unknown as Pedido),
    subtotal: n(p.subtotal),
    taxa_entrega: n(p.taxa_entrega),
    total: n(p.total),
    troco_para: p.troco_para == null ? null : n(p.troco_para),
    itens: itens.map((i) => ({ ...(i as unknown as Pedido["itens"][number]), preco_unitario: n(i.preco_unitario) })),
  };
}

export async function listarPedidos(f: { lojaId?: string; abertos?: boolean; desdeDias?: number; limite?: number } = {}): Promise<Pedido[]> {
  const desde = f.desdeDias != null ? new Date(Date.now() - f.desdeDias * 86400000).toISOString() : null;
  const abertos: StatusPedido[] = ["pendente", "confirmado", "em_preparo", "pronto", "em_rota"];
  const sb = await supabaseServidor();
  if (!sb) {
    return demo
      .banco()
      .pedidos.filter((p) => (!f.lojaId || p.loja_id === f.lojaId) && (!f.abertos || abertos.includes(p.status)) && (!desde || p.created_at >= desde))
      .slice(-(f.limite ?? 500))
      .map((p) => ({ ...p }));
  }
  let q = sb.from("pedidos").select(COLUNAS_PEDIDO).order("created_at", { ascending: true }).limit(f.limite ?? 500);
  if (f.lojaId) q = q.eq("loja_id", f.lojaId);
  if (f.abertos) q = q.in("status", abertos);
  if (desde) q = q.gte("created_at", desde);
  const { data } = await q;
  return (data ?? []).map(pedidoDoBanco);
}

/** Pedido para a tela do cliente (o cliente não tem login: lê com a service role, pelo id não adivinhável). */
export async function pedidoPorId(id: string): Promise<Pedido | null> {
  const sb = await supabaseServidor();
  if (!sb) {
    const p = demo.banco().pedidos.find((x) => x.id === id);
    return p ? { ...p } : null;
  }
  const svc = supabaseServico() ?? sb;
  const { data } = await svc.from("pedidos").select(COLUNAS_PEDIDO).eq("id", id).maybeSingle();
  return data ? pedidoDoBanco(data) : null;
}

export async function listarSolicitacoes(f: { lojaId?: string } = {}): Promise<Solicitacao[]> {
  const sb = await supabaseServidor();
  if (!sb) {
    return demo
      .banco()
      .solicitacoes.filter((s) => !f.lojaId || s.loja_id === f.lojaId)
      .map((s) => ({ ...s, itens: s.itens.map((i) => ({ ...i })) }))
      .reverse();
  }
  let q = sb
    .from("solicitacoes_estoque")
    .select("id, numero, loja_id, status, observacao, resposta, created_at, enviada_em, recebida_em, solicitado_por, enviado_por, recebido_por, itens_solicitacao(produto_id, quantidade, enviada, produtos(nome, sku))")
    .order("created_at", { ascending: false })
    .limit(200);
  if (f.lojaId) q = q.eq("loja_id", f.lojaId);
  const { data } = await q;
  return (data ?? []).map((s) => ({
    id: s.id,
    numero: s.numero,
    loja_id: s.loja_id,
    status: s.status,
    observacao: s.observacao,
    resposta: s.resposta,
    created_at: s.created_at,
    enviada_em: s.enviada_em,
    recebida_em: s.recebida_em,
    autores: { pedido: s.solicitado_por, envio: s.enviado_por, recebimento: s.recebido_por },
    itens: (s.itens_solicitacao ?? []).map((i: Record<string, unknown>) => {
      const p = (Array.isArray(i.produtos) ? i.produtos[0] : i.produtos) as { nome: string; sku: string | null } | null;
      return { produto_id: i.produto_id as string, nome: p?.nome ?? "?", sku: p?.sku ?? null, quantidade: i.quantidade as number, enviada: (i.enviada as number) ?? null };
    }),
  }));
}

/** Últimas movimentações de estoque (de uma loja ou da rede toda), sem as vendas */
export async function movimentacoes(lojaId: string | null, limite = 30, opcoes: { semVendas?: boolean; desdeDias?: number } = {}) {
  const desde = opcoes.desdeDias != null ? new Date(Date.now() - opcoes.desdeDias * 86400000).toISOString() : null;
  const sb = await supabaseServidor();
  if (!sb)
    return demo
      .banco()
      .movs.filter((m) => (!lojaId || m.loja_id === lojaId) && (!opcoes.semVendas || m.tipo !== "venda") && (!desde || m.created_at >= desde))
      .slice(0, limite)
      .map((m) => ({ ...m, compra_id: m.compra_id ?? null, autor: m.autor ?? null }));
  let q = sb
    .from("movimentacoes_estoque")
    .select("id, loja_id, produto_id, tipo, quantidade, saldo_apos, observacao, created_at, compra_id, autor:usuario_id")
    .order("created_at", { ascending: false })
    .limit(limite);
  if (lojaId) q = q.eq("loja_id", lojaId);
  if (opcoes.semVendas) q = q.neq("tipo", "venda");
  if (desde) q = q.gte("created_at", desde);
  const { data } = await q;
  return data ?? [];
}

/** Compras locais com nota (de uma filial ou da rede toda) */
export async function listarCompras(f: { lojaId?: string; desdeDias?: number } = {}): Promise<Compra[]> {
  const desde = f.desdeDias != null ? new Date(Date.now() - f.desdeDias * 86400000).toISOString() : null;
  const sb = await supabaseServidor();
  if (!sb)
    return demo
      .banco()
      .compras.filter((c) => (!f.lojaId || c.loja_id === f.lojaId) && (!desde || c.created_at >= desde))
      .map((c) => ({ ...c, itens: c.itens.map((i) => ({ ...i })) }))
      .reverse();
  let q = sb
    .from("compras")
    .select("id, numero, loja_id, fornecedor, fornecedor_cnpj, numero_nota, data_compra, valor_total, nota_tipo, observacao, created_at, autor:registrado_por, itens_compra(produto_id, quantidade, custo_unitario, produto_novo, produtos(nome))")
    .order("created_at", { ascending: false })
    .limit(300);
  if (f.lojaId) q = q.eq("loja_id", f.lojaId);
  if (desde) q = q.gte("created_at", desde);
  const { data } = await q;
  return (data ?? []).map((c) => ({
    ...c,
    valor_total: n(c.valor_total),
    nota_tipo: c.nota_tipo as TipoNota,
    itens: (c.itens_compra ?? []).map((i: Record<string, unknown>) => {
      const p = (Array.isArray(i.produtos) ? i.produtos[0] : i.produtos) as { nome: string } | null;
      return { produto_id: i.produto_id as string, nome: p?.nome ?? "?", quantidade: i.quantidade as number, custo_unitario: n(i.custo_unitario), produto_novo: !!i.produto_novo };
    }),
  }));
}

// ---------------------------------------------------------------------
// Resumos
// ---------------------------------------------------------------------
const diaSP = (iso: string) => new Date(iso).toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
export const hojeSP = () => diaSP(new Date().toISOString());

export function resumir(pedidos: Pedido[]) {
  const validos = pedidos.filter((p) => p.status !== "cancelado" && ["pago", "nao_se_aplica"].includes(p.status_pagamento));
  const hoje = hojeSP();
  const deHoje = validos.filter((p) => diaSP(p.created_at) === hoje);
  const faturamento = (l: Pedido[]) => l.reduce((s, p) => s + p.total, 0);
  const dias: { dia: string; total: number; pedidos: number }[] = [];
  for (let d = 6; d >= 0; d--) {
    const dia = diaSP(new Date(Date.now() - d * 86400000).toISOString());
    const l = validos.filter((p) => diaSP(p.created_at) === dia);
    dias.push({ dia, total: faturamento(l), pedidos: l.length });
  }
  return {
    hoje: { faturamento: faturamento(deHoje), pedidos: deHoje.length },
    semana: { faturamento: faturamento(validos), pedidos: validos.length },
    emAndamento: pedidos.filter((p) => ["confirmado", "em_preparo", "pronto", "em_rota"].includes(p.status) && p.status_pagamento !== "aguardando").length,
    aguardandoPagamento: pedidos.filter((p) => p.status_pagamento === "aguardando").length,
    dias,
  };
}

/** Instante de N dias atrás (ISO) */
export const diasAtras = (dias: number) => new Date(Date.now() - dias * 86400000).toISOString();

/** Promoções cadastradas (de uma filial — inclui as da rede que valem nela — ou todas) */
export async function listarPromocoes(f: { lojaId?: string } = {}): Promise<Promocao[]> {
  const sb = await supabaseServidor();
  if (!sb)
    return demo
      .banco()
      .promocoes.filter((p) => !f.lojaId || !p.loja_id || p.loja_id === f.lojaId)
      .map((p) => ({ ...p }))
      .reverse();
  const t = (await tenantAtual())!;
  let q = sb
    .from("promocoes")
    .select("id, produto_id, loja_id, preco, quantidade, vendidas, inicio, fim, encerrada_em, motivo_encerramento, created_at, produtos(nome, sku, preco)")
    .eq("tenant_id", t.id)
    .order("created_at", { ascending: false })
    .limit(300);
  if (f.lojaId) q = q.or(`loja_id.is.null,loja_id.eq.${f.lojaId}`);
  const { data } = await q;
  return (data ?? []).map((p) => {
    const prod = (Array.isArray(p.produtos) ? p.produtos[0] : p.produtos) as { nome: string; sku: string | null; preco: number } | null;
    return { ...p, preco: n(p.preco), produto: prod?.nome ?? "?", sku: prod?.sku ?? null, preco_normal: n(prod?.preco) } as Promocao;
  });
}

export const agoraIso = () => new Date().toISOString();

/** Catálogo completo para a matriz: inclui fora de linha e os locais das filiais (sem saldo) */
export async function listarCatalogo(): Promise<(Produto & { ativo: boolean })[]> {
  const sb = await supabaseServidor();
  if (!sb) return demo.banco().produtos.map((p) => ({ ...p, ativo: p.ativo !== false, estoque: 0, estoque_minimo: 0 }));
  const t = (await tenantAtual())!;
  const { data } = await sb
    .from("produtos")
    .select("id, slug, nome, sku, marca, ean, categoria_id, volume_ml, teor_alcoolico, embalagem, vende_gelada, retornavel, preco, preco_promocional, imagem_url, imagem_credito, imagem_credito_url, destaque, loja_exclusiva_id, ativo")
    .eq("tenant_id", t.id)
    .order("nome");
  return (data ?? []).map((p) => ({
    ...p,
    preco: n(p.preco),
    preco_promocional: null,
    teor_alcoolico: p.teor_alcoolico == null ? null : n(p.teor_alcoolico),
    estoque: 0,
    estoque_minimo: 0,
  }));
}

/** Equipe (da empresa toda ou de uma filial) */
export async function listarMembros(f: { lojaId?: string } = {}): Promise<Membro[]> {
  const sb = await supabaseServidor();
  if (!sb) return demo.banco().membros.filter((m) => !f.lojaId || m.loja_id === f.lojaId).map((m) => ({ ...m }));
  const t = (await tenantAtual())!;
  let q = sb.from("membros").select("user_id, nome, email, papel, loja_id, ativo, created_at").eq("tenant_id", t.id).order("created_at");
  if (f.lojaId) q = q.eq("loja_id", f.lojaId);
  const { data } = await q;
  const membros = (data ?? []) as Membro[];
  // convite aceito? (quem nunca entrou ainda não definiu a senha)
  const svc = supabaseServico();
  if (svc && membros.length) {
    const { data: u } = await svc.auth.admin.listUsers({ perPage: 1000 });
    const entrou = new Map((u?.users ?? []).map((x) => [x.id, !!x.last_sign_in_at]));
    for (const m of membros) m.pendente = entrou.has(m.user_id) ? !entrou.get(m.user_id) : false;
  }
  return membros;
}
