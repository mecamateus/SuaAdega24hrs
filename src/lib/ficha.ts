import "server-only";
import documentos from "../../supabase/fichas.json";
import demo from "../../supabase/catalogo-demo.json";
import { supabaseServidor } from "./supabase/server";
import { TENANT_SLUG } from "./supabase/config";

/** Documento livre da ficha (JSONB): cada categoria tem campos próprios. */
export type Ficha = Record<string, unknown>;
type CampoEsquema = { chave: string; rotulo: string };

const ROTULO_PADRAO = (chave: string) => chave.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());

function valorLegivel(v: unknown): string | null {
  if (v == null || v === "") return null;
  if (typeof v === "boolean") return v ? "Sim" : null;
  if (Array.isArray(v)) return v.map(String).join(", ");
  if (typeof v === "number") return v.toLocaleString("pt-BR");
  if (typeof v === "object") return null;
  return String(v);
}

/**
 * Lê a ficha documental do produto e o "esquema de leitura" da categoria e devolve as linhas para exibir,
 * na ordem do esquema; campos extras do documento (fora do esquema) aparecem no fim.
 * Se o banco ainda não tiver a migração 000011, devolve lista vazia (a página continua funcionando).
 */
export async function linhasDaFicha(produtoId: string, produtoSlug: string, categoriaId: string | null, categoriaSlug?: string) {
  let ficha: Ficha = {};
  let esquema: CampoEsquema[] = [];
  const sb = await supabaseServidor();
  if (!sb) {
    ficha = (documentos.fichas as Record<string, Ficha>)[produtoSlug] ?? {};
    esquema = (documentos.esquemas as Record<string, CampoEsquema[]>)[categoriaSlug ?? ""] ?? [];
  } else {
    const [p, c] = await Promise.all([
      sb.from("produtos").select("ficha").eq("id", produtoId).maybeSingle(),
      categoriaId ? sb.from("categorias").select("esquema_ficha").eq("id", categoriaId).maybeSingle() : Promise.resolve({ data: null, error: null }),
    ]);
    ficha = (p.data as { ficha?: Ficha } | null)?.ficha ?? {};
    esquema = (c.data as { esquema_ficha?: CampoEsquema[] } | null)?.esquema_ficha ?? [];
  }
  const conhecidas = new Set(esquema.map((e) => e.chave));
  const ordem = [...esquema, ...Object.keys(ficha).filter((k) => !conhecidas.has(k)).map((k) => ({ chave: k, rotulo: ROTULO_PADRAO(k) }))];
  return ordem
    .map(({ chave, rotulo }) => [rotulo, valorLegivel(ficha[chave])] as const)
    .filter((l): l is readonly [string, string] => l[1] != null);
}

export type Faceta = { chave: string; rotulo: string; valores: { valor: string; total: number; filtro: string }[] };

/** Agrupa os valores da ficha numa categoria (facetas_ficha no banco; no modo demo, calcula do JSON). */
export async function facetasDaCategoria(categoriaSlug: string): Promise<Faceta[]> {
  const esquema = (documentos.esquemas as Record<string, CampoEsquema[]>)[categoriaSlug] ?? [];
  type Linha = { chave: string; valor: string; total: number; filtro: Ficha };
  let linhas: Linha[] = [];
  const sb = await supabaseServidor();
  if (sb) {
    const { data, error } = await sb.rpc("facetas_ficha", { p_tenant: TENANT_SLUG, p_categoria: categoriaSlug });
    if (error) return [];
    linhas = (data as Linha[]) ?? [];
  } else {
    const conta = new Map<string, Linha>();
    for (const [slug, f] of Object.entries(documentos.fichas as Record<string, Ficha>)) {
      if (!slugsDaCategoria(categoriaSlug).has(slug)) continue;
      for (const [chave, v] of Object.entries(f)) {
        for (const item of Array.isArray(v) ? v : [v]) {
          const filtro = { [chave]: Array.isArray(v) ? [item] : item };
          const k = JSON.stringify(filtro);
          const atual = conta.get(k) ?? { chave, valor: String(item), total: 0, filtro };
          atual.total++;
          conta.set(k, atual);
        }
      }
    }
    linhas = [...conta.values()].sort((a, b) => b.total - a.total);
  }
  // só campos úteis para filtrar: do esquema, com 2 a 16 valores e sem "Não" de booleanos
  return esquema
    .map(({ chave, rotulo }) => ({
      chave,
      rotulo,
      valores: linhas
        .filter((l) => l.chave === chave && l.valor !== "false")
        .map((l) => ({ valor: l.valor === "true" ? "Sim" : l.valor, total: Number(l.total), filtro: JSON.stringify(l.filtro) })),
    }))
    .filter((f) => f.valores.length >= 2 && f.valores.length <= 16 || (f.valores.length === 1 && f.valores[0].valor === "Sim"));
}

/** Slugs dos produtos cuja ficha contém o documento `filtro` (operador @> no banco). */
export async function slugsPorFicha(filtro: Ficha, categoriaSlug: string): Promise<Set<string>> {
  const sb = await supabaseServidor();
  if (sb) {
    const { data, error } = await sb.rpc("produtos_por_ficha", { p_tenant: TENANT_SLUG, p_filtro: filtro, p_categoria: categoriaSlug }).select("slug");
    if (error) return new Set();
    return new Set((data as { slug: string }[]).map((p) => p.slug));
  }
  const contem = (doc: unknown, sub: unknown): boolean =>
    Array.isArray(sub)
      ? Array.isArray(doc) && sub.every((s) => doc.some((d) => contem(d, s)))
      : sub && typeof sub === "object"
        ? !!doc && typeof doc === "object" && Object.entries(sub).every(([k, v]) => contem((doc as Ficha)[k], v))
        : doc === sub;
  return new Set(
    Object.entries(documentos.fichas as Record<string, Ficha>)
      .filter(([slug, f]) => slugsDaCategoria(categoriaSlug).has(slug) && contem(f, filtro))
      .map(([slug]) => slug),
  );
}

// modo demo (sem Supabase): categoria de cada produto vem do catálogo de demonstração
function slugsDaCategoria(categoriaSlug: string): Set<string> {
  const d = demo as unknown as { produtos: { nome: string; c: string }[] };
  return new Set(d.produtos.filter((p) => p.c === categoriaSlug).map((p) => slugify(p.nome)));
}
const slugify = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/['’]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
