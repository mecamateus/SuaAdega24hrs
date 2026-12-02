// Gera supabase/seed.sql a partir de supabase/catalogo-demo.json
// Uso: npm run seed:gerar
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { saldoDemo } from "./estoque-lojas.mjs";

const dados = JSON.parse(readFileSync(new URL("../supabase/catalogo-demo.json", import.meta.url), "utf8"));

// UUIDs determinísticos para o seed ser reexecutável
const uuid = (s) => {
  const h = createHash("sha1").update("suaadega24hrs:" + s).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
};
const q = (v) => (v === null || v === undefined ? "null" : typeof v === "number" || typeof v === "boolean" ? String(v) : `'${String(v).replace(/'/g, "''")}'`);
export const slugify = (s) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/['’]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const t = dados.tenant;
const tid = uuid("tenant:" + t.slug);
const out = [];

out.push(`-- GERADO por scripts/gerar-seed.mjs — não editar à mão`);
out.push(`insert into tenants (id, slug, nome, whatsapp, taxa_entrega, pedido_minimo, raio_entrega_km) values (${q(tid)}, ${q(t.slug)}, ${q(t.nome)}, ${q(t.whatsapp)}, ${t.taxa_entrega}, ${t.pedido_minimo}, ${t.raio_entrega_km}) on conflict (id) do nothing;`);
const lojas = dados.lojas.map((l) => ({ ...l, id: uuid("loja:" + t.slug + ":" + l.slug) }));
for (const l of lojas) {
  out.push(
    `insert into lojas (id, tenant_id, slug, nome, tipo, principal, endereco, whatsapp, chave_pix, taxa_entrega, pedido_minimo) values (` +
      [l.id, tid, l.slug, l.nome, l.tipo, l.tipo === "matriz", JSON.stringify(l.endereco), l.whatsapp ?? null, l.chave_pix ?? null, l.taxa_entrega ?? null, l.pedido_minimo ?? null].map(q).join(", ") +
      `) on conflict (id) do nothing;`
  );
}

dados.categorias.forEach((c, i) => {
  out.push(`insert into categorias (id, tenant_id, nome, slug, icone, ordem) values (${q(uuid("cat:" + c.slug))}, ${q(tid)}, ${q(c.nome)}, ${q(c.slug)}, ${q(c.icone)}, ${i}) on conflict (id) do nothing;`);
});

for (const p of dados.produtos) {
  const slug = slugify(p.nome);
  const pid = uuid("prod:" + slug);
  out.push(
    `insert into produtos (id, tenant_id, categoria_id, nome, slug, sku, marca, ean, volume_ml, teor_alcoolico, embalagem, unidades_por_pack, retornavel, vende_gelada, preco, preco_promocional, imagem_url, imagem_credito, imagem_credito_url, destaque) values (` +
      [pid, tid, uuid("cat:" + p.c), p.nome, slug, p.sku ?? null, p.marca ?? null, p.ean ?? null, p.volume_ml ?? null, p.abv ?? null, p.emb, p.pack ?? 1, !!p.retornavel, !!p.gelada, p.preco, null, p.img ?? null, p.credito ?? null, p.credito_url ?? null, !!p.destaque].map(q).join(", ") +
      `) on conflict (id) do nothing;`
  );
  for (const l of lojas) {
    const minimo = l.tipo === "matriz" ? p.min * 4 : p.min;
    out.push(`insert into estoque (tenant_id, loja_id, produto_id, quantidade, minimo) values (${q(tid)}, ${q(l.id)}, ${q(pid)}, ${saldoDemo(l.slug, l.tipo, slug, p.estoque)}, ${minimo}) on conflict do nothing;`);
  }
}

// Promoções (lote de unidades + prazo relativo à data em que o seed roda)
for (const pr of dados.promocoes ?? []) {
  const pid = uuid("prod:" + slugify(pr.produto));
  const loja = pr.filial ? q(uuid("loja:" + t.slug + ":" + pr.filial)) : "null";
  const fim = pr.dias ? `now() + interval '${pr.dias} days'` : "null";
  out.push(
    `insert into promocoes (tenant_id, produto_id, loja_id, preco, quantidade, vendidas, inicio, fim) values (${q(tid)}, ${q(pid)}, ${loja}, ${pr.preco}, ${pr.quantidade}, ${pr.vendidas ?? 0}, now() - interval '1 day', ${fim});`
  );
}

// Fichas documentais (JSONB) por produto e esquema de exibição por categoria — ver migração 000011
const docs = JSON.parse(readFileSync(new URL("../supabase/fichas.json", import.meta.url), "utf8"));
for (const [cat, esquema] of Object.entries(docs.esquemas)) {
  out.push(`update categorias set esquema_ficha = ${q(JSON.stringify(esquema))}::jsonb where tenant_id = ${q(tid)} and slug = ${q(cat)};`);
}
for (const [slug, ficha] of Object.entries(docs.fichas)) {
  out.push(`update produtos set ficha = ${q(JSON.stringify(ficha))}::jsonb where tenant_id = ${q(tid)} and slug = ${q(slug)};`);
}

writeFileSync(new URL("../supabase/seed.sql", import.meta.url), out.join("\n") + "\n");
console.log(`seed.sql: ${lojas.length} lojas, ${dados.categorias.length} categorias, ${dados.produtos.length} produtos`);
