import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import demo from "../../supabase/catalogo-demo.json";
import { listarLojas, produtosDaLoja, tenantAtual } from "./dados";
import { supabaseServidor } from "./supabase/server";
import type { Categoria, Loja, Vitrine } from "./tipos";

/** Cookie com a filial escolhida pelo cliente (definido por /f/<slug> ou pelo seletor de filial) */
export const COOKIE_LOJA = "sa24_loja";

/** Filial cuja loja online o cliente está vendo. Sem escolha, a primeira filial ativa. */
export const filialAtual = cache(async (): Promise<{ loja: Loja; filiais: Loja[] }> => {
  const lojas = await listarLojas();
  const filiais = lojas.filter((l) => l.tipo === "filial" && l.ativo);
  const slug = (await cookies()).get(COOKIE_LOJA)?.value;
  const loja = filiais.find((l) => l.slug === slug) ?? filiais[0];
  if (!loja) throw new Error("Nenhuma filial ativa cadastrada");
  return { loja, filiais };
});

const categoriasDemo = (): Categoria[] => demo.categorias.map((c) => ({ id: c.slug, slug: c.slug, nome: c.nome, icone: c.icone }));

/** Catálogo com o saldo da filial atual. */
export const carregarVitrine = cache(async (): Promise<Vitrine> => {
  const { loja } = await filialAtual();
  const produtos = await produtosDaLoja(loja.id);
  const sb = await supabaseServidor();

  if (!sb) {
    const t = demo.tenant;
    return {
      adega: { id: t.slug, slug: t.slug, nome: t.nome, whatsapp: loja.whatsapp, logo_url: null, aberto_24h: true, taxa_entrega: loja.taxa_entrega, pedido_minimo: loja.pedido_minimo },
      loja,
      categorias: categoriasDemo(),
      produtos,
      demo: true,
    };
  }

  const t = (await tenantAtual())!;
  const { data: categorias } = await sb.from("categorias").select("id, slug, nome, icone").eq("tenant_id", t.id).order("ordem");
  return {
    adega: { id: t.id, slug: "", nome: t.nome, whatsapp: loja.whatsapp, logo_url: null, aberto_24h: true, taxa_entrega: loja.taxa_entrega, pedido_minimo: loja.pedido_minimo },
    loja,
    categorias: categorias ?? [],
    produtos,
    demo: false,
  };
});

/** Catálogo da empresa sem saldo de loja (painéis) */
export const carregarCategorias = cache(async (): Promise<Categoria[]> => {
  const sb = await supabaseServidor();
  if (!sb) return categoriasDemo();
  const t = (await tenantAtual())!;
  const { data } = await sb.from("categorias").select("id, slug, nome, icone").eq("tenant_id", t.id).order("ordem");
  return data ?? [];
});
