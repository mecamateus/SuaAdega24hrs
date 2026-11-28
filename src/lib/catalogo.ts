import "server-only";
import { cache } from "react";
import demo from "../../supabase/catalogo-demo.json";
import { supabaseServidor } from "./supabase/server";
import { TENANT_SLUG } from "./supabase/config";
import type { Categoria, Produto, Vitrine } from "./tipos";

const slugify = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/['’]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

function vitrineDemo(): Vitrine {
  const categorias: Categoria[] = demo.categorias.map((c) => ({ id: c.slug, slug: c.slug, nome: c.nome, icone: c.icone }));
  const produtos: Produto[] = demo.produtos.map((p) => {
    const slug = slugify(p.nome);
    return {
      id: slug,
      slug,
      nome: p.nome,
      marca: "marca" in p ? (p.marca ?? null) : null,
      sku: p.sku,
      ean: "ean" in p ? (p.ean ?? null) : null,
      categoria_id: p.c,
      volume_ml: p.volume_ml ?? null,
      teor_alcoolico: "abv" in p ? (p.abv ?? null) : null,
      embalagem: p.emb,
      vende_gelada: "gelada" in p ? !!p.gelada : false,
      retornavel: "retornavel" in p ? !!p.retornavel : false,
      preco: p.preco,
      preco_promocional: "promo" in p ? (p.promo ?? null) : null,
      imagem_url: "img" in p ? (p.img ?? null) : null,
      imagem_credito: "credito" in p ? (p.credito ?? null) : null,
      imagem_credito_url: "credito_url" in p ? (p.credito_url ?? null) : null,
      destaque: "destaque" in p ? !!p.destaque : false,
      estoque: p.estoque,
      estoque_minimo: p.min,
    };
  });
  const t = demo.tenant;
  return {
    adega: {
      id: t.slug,
      slug: t.slug,
      nome: t.nome,
      whatsapp: t.whatsapp,
      logo_url: null,
      aberto_24h: true,
      taxa_entrega: t.taxa_entrega,
      pedido_minimo: t.pedido_minimo,
    },
    categorias,
    produtos,
    demo: true,
  };
}

/** Catálogo da adega com saldo de estoque. Sem Supabase configurado, devolve o catálogo de demonstração. */
export const carregarVitrine = cache(async (): Promise<Vitrine> => {
  const sb = await supabaseServidor();
  if (!sb) return vitrineDemo();

  const { data: adega, error } = await sb
    .from("tenants")
    .select("id, slug, nome, whatsapp, logo_url, aberto_24h, taxa_entrega, pedido_minimo")
    .eq("slug", TENANT_SLUG)
    .single();
  if (error || !adega) throw new Error(`Adega "${TENANT_SLUG}" não encontrada no Supabase`);

  const [{ data: categorias }, { data: produtos }] = await Promise.all([
    sb.from("categorias").select("id, slug, nome, icone").eq("tenant_id", adega.id).order("ordem"),
    sb
      .from("produtos")
      .select(
        "id, slug, nome, sku, marca, ean, categoria_id, volume_ml, teor_alcoolico, embalagem, vende_gelada, retornavel, preco, preco_promocional, imagem_url, imagem_credito, imagem_credito_url, destaque, estoque(quantidade, minimo)"
      )
      .eq("tenant_id", adega.id)
      .eq("ativo", true)
      .order("nome"),
  ]);

  return {
    adega: { ...adega, taxa_entrega: Number(adega.taxa_entrega), pedido_minimo: Number(adega.pedido_minimo) },
    categorias: categorias ?? [],
    produtos: (produtos ?? []).map(({ estoque, ...p }) => {
      const saldo = Array.isArray(estoque) ? estoque[0] : estoque;
      return {
        ...p,
        preco: Number(p.preco),
        preco_promocional: p.preco_promocional == null ? null : Number(p.preco_promocional),
        teor_alcoolico: p.teor_alcoolico == null ? null : Number(p.teor_alcoolico),
        estoque: saldo?.quantidade ?? 0,
        estoque_minimo: saldo?.minimo ?? 0,
      };
    }),
    demo: false,
  };
});
