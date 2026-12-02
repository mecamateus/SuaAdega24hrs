import { supabase } from "./supabase";
import { TENANT_SLUG } from "./config";
import type { Categoria, Loja, Membro, PedidoEquipe, Produto, StatusPedido } from "./tipos";

const n = (v: unknown) => (v == null ? 0 : Number(v));

let tenantId: string | null = null;
export async function idDaEmpresa(): Promise<string> {
  if (tenantId) return tenantId;
  const { data, error } = await supabase.from("tenants").select("id").eq("slug", TENANT_SLUG).single();
  if (error || !data) throw new Error("Não foi possível carregar a loja. Verifique a internet.");
  tenantId = data.id as string;
  return tenantId;
}

export async function listarFiliais(): Promise<Loja[]> {
  const t = await idDaEmpresa();
  const { data, error } = await supabase
    .from("lojas")
    .select("id, slug, nome, tipo, whatsapp, taxa_entrega, pedido_minimo, ativo")
    .eq("tenant_id", t)
    .order("nome");
  if (error) throw new Error(error.message);
  return (data ?? []).map((l) => ({ ...l, taxa_entrega: n(l.taxa_entrega), pedido_minimo: n(l.pedido_minimo) })) as Loja[];
}

export async function listarCategorias(): Promise<Categoria[]> {
  const t = await idDaEmpresa();
  const { data, error } = await supabase.from("categorias").select("id, slug, nome, icone").eq("tenant_id", t).order("ordem");
  if (error) throw new Error(error.message);
  return (data ?? []) as Categoria[];
}

/** Catálogo com o saldo e as promoções de UMA filial (mesma regra da loja online). */
export async function produtosDaLoja(lojaId: string): Promise<Produto[]> {
  const t = await idDaEmpresa();
  const [prod, saldos, promos] = await Promise.all([
    supabase
      .from("produtos")
      .select("id, slug, nome, marca, ean, sku, categoria_id, volume_ml, teor_alcoolico, embalagem, vende_gelada, preco, imagem_url, destaque")
      .eq("tenant_id", t)
      .eq("ativo", true)
      .or(`loja_exclusiva_id.is.null,loja_exclusiva_id.eq.${lojaId}`)
      .order("nome"),
    supabase.from("estoque").select("produto_id, quantidade").eq("loja_id", lojaId),
    supabase.from("promocoes_vigentes").select("produto_id, preco, restantes").eq("loja_id", lojaId),
  ]);
  if (prod.error) throw new Error(prod.error.message);
  const saldo = new Map((saldos.data ?? []).map((s) => [s.produto_id as string, n(s.quantidade)]));
  const promo = new Map((promos.data ?? []).map((p) => [p.produto_id as string, { preco: n(p.preco), restantes: n(p.restantes) }]));
  return (prod.data ?? []).map((p) => ({
    ...(p as Omit<Produto, "estoque" | "promocao" | "preco_promocional">),
    preco: n(p.preco),
    teor_alcoolico: p.teor_alcoolico == null ? null : n(p.teor_alcoolico),
    promocao: promo.get(p.id as string) ?? null,
    preco_promocional: promo.get(p.id as string)?.preco ?? null,
    estoque: saldo.get(p.id as string) ?? 0,
  }));
}

/** Ficha técnica (documento JSONB, ver docs/nosql). Vazia se o banco ainda não tiver a coluna. */
export async function fichaDoProduto(id: string): Promise<Record<string, unknown>> {
  const { data, error } = await supabase.from("produtos").select("ficha").eq("id", id).maybeSingle();
  if (error || !data) return {};
  return ((data as { ficha?: Record<string, unknown> }).ficha ?? {}) as Record<string, unknown>;
}

// ---------------------------------------------------------------- equipe (com login, protegido por RLS)

export async function meuPerfil(): Promise<Membro | null> {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return null;
  const t = await idDaEmpresa();
  const { data } = await supabase.from("membros").select("papel, nome, loja_id, tenant_id").eq("user_id", u.user.id).eq("tenant_id", t).maybeSingle();
  return (data as Membro | null) ?? null;
}

export async function pedidosDaLoja(lojaId: string, abertos: boolean): Promise<PedidoEquipe[]> {
  let q = supabase
    .from("pedidos")
    .select("id, numero, status, status_pagamento, canal, tipo_entrega, cliente_nome, total, created_at, itens_pedido(nome, quantidade)")
    .eq("loja_id", lojaId)
    .order("created_at", { ascending: false })
    .limit(60);
  if (abertos) q = q.in("status", ["pendente", "confirmado", "em_preparo", "pronto", "em_rota"]);
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  return (data ?? []).map((p) => ({ ...p, total: n(p.total) })) as PedidoEquipe[];
}

export async function mudarStatus(id: string, de: StatusPedido, para: StatusPedido) {
  const { data, error } = await supabase
    .from("pedidos")
    .update({ status: para })
    .eq("id", id)
    .eq("status", de)
    .neq("status_pagamento", "aguardando")
    .select("id");
  if (error) throw new Error(error.message);
  if (!data?.length) throw new Error("O pedido mudou ou ainda aguarda o pagamento. Atualize a lista.");
}

export async function cancelarPedido(id: string) {
  const { error } = await supabase.rpc("cancelar_pedido", { p_pedido: id, p_motivo: "Cancelado pelo app" });
  if (error) throw new Error(error.message);
}

export interface LinhaEstoque {
  produto_id: string;
  quantidade: number;
  minimo: number;
  produto: { nome: string; ean: string | null; sku: string | null; imagem_url: string | null };
}

export async function estoqueDaLoja(lojaId: string): Promise<LinhaEstoque[]> {
  const { data, error } = await supabase
    .from("estoque")
    .select("produto_id, quantidade, minimo, produto:produtos(nome, ean, sku, imagem_url)")
    .eq("loja_id", lojaId);
  if (error) throw new Error(error.message);
  return ((data ?? []) as unknown as LinhaEstoque[]).sort((a, b) => a.produto.nome.localeCompare(b.produto.nome));
}

export async function movimentarEstoque(lojaId: string, produtoId: string, tipo: "entrada" | "saida" | "perda" | "ajuste", quantidade: number, observacao: string) {
  const { error } = await supabase.rpc("movimentar_estoque", {
    p_loja: lojaId,
    p_produto: produtoId,
    p_tipo: tipo,
    p_quantidade: quantidade,
    p_observacao: observacao || null,
  });
  if (error) throw new Error(error.message);
}

// ---------------------------------------------------------------- catálogo (matriz): CRUD de produtos

export interface ProdutoCadastro {
  id?: string;
  nome: string;
  marca: string | null;
  categoria_id: string | null;
  ean: string | null;
  sku: string | null;
  volume_ml: number | null;
  preco: number;
  vende_gelada: boolean;
  ativo: boolean;
}

export async function listarProdutosCadastro(): Promise<(ProdutoCadastro & { id: string; imagem_url: string | null })[]> {
  const t = await idDaEmpresa();
  const { data, error } = await supabase
    .from("produtos")
    .select("id, nome, marca, categoria_id, ean, sku, volume_ml, preco, vende_gelada, ativo, imagem_url")
    .eq("tenant_id", t)
    .order("nome");
  if (error) throw new Error(error.message);
  return (data ?? []).map((p) => ({ ...p, preco: n(p.preco) })) as (ProdutoCadastro & { id: string; imagem_url: string | null })[];
}

const slugify = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** Cria (sem id) ou atualiza (com id) um produto. RLS: só a matriz escreve no catálogo. */
export async function salvarProduto(p: ProdutoCadastro) {
  const t = await idDaEmpresa();
  const campos = {
    nome: p.nome.trim(),
    marca: p.marca?.trim() || null,
    categoria_id: p.categoria_id,
    ean: p.ean?.trim() || null,
    sku: p.sku?.trim() || null,
    volume_ml: p.volume_ml,
    preco: p.preco,
    vende_gelada: p.vende_gelada,
    ativo: p.ativo,
  };
  const r = p.id
    ? await supabase.from("produtos").update(campos).eq("id", p.id).select("id")
    : await supabase.from("produtos").insert({ ...campos, tenant_id: t, slug: `${slugify(p.nome)}-${Date.now().toString(36)}` }).select("id");
  if (r.error) throw new Error(r.error.code === "23505" ? "Já existe um produto com esse EAN ou SKU." : r.error.message);
  if (!r.data?.length) throw new Error("Sem permissão para alterar o catálogo.");
  return r.data[0].id as string;
}

export async function produtoPorCodigo(lojaId: string, codigo: string): Promise<LinhaEstoque | null> {
  const linhas = await estoqueDaLoja(lojaId);
  return linhas.find((l) => l.produto.ean === codigo || l.produto.sku === codigo) ?? null;
}
