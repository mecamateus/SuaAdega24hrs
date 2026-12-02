import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { ImagemProduto } from "@/components/imagem-produto";
import { AdicionarAoCarrinho } from "./adicionar";
import { carregarVitrine } from "@/lib/catalogo";
import { reais, volume } from "@/lib/formatar";
import { precoFinal, temAlcool } from "@/lib/tipos";
import { linhasDaFicha } from "@/lib/ficha";

export const dynamic = "force-dynamic";

export async function generateMetadata(props: PageProps<"/produto/[slug]">) {
  const { slug } = await props.params;
  const { produtos } = await carregarVitrine();
  const p = produtos.find((x) => x.slug === slug);
  return { title: p?.nome ?? "Produto" };
}

export default async function ProdutoPage(props: PageProps<"/produto/[slug]">) {
  const { slug } = await props.params;
  const { produtos, categorias } = await carregarVitrine();
  const p = produtos.find((x) => x.slug === slug);
  if (!p) notFound();
  const c = categorias.find((x) => x.id === p.categoria_id);
  // ficha técnica: documento JSONB com campos próprios da categoria (estilo, uvas, sabor...)
  const tecnica = await linhasDaFicha(p.id, p.slug, p.categoria_id, c?.slug);

  const ficha = [
    ["Marca", p.marca],
    ["Volume", volume(p.volume_ml)],
    ["Teor alcoólico", p.teor_alcoolico == null ? null : temAlcool(p) ? `${p.teor_alcoolico.toLocaleString("pt-BR")}%` : "Sem álcool"],
    ["Embalagem", p.embalagem],
    ["Retornável", p.retornavel ? "Sim — traga o casco" : null],
    ["SKU", p.sku],
    ["EAN", p.ean],
  ].filter(([, v]) => v);

  return (
    <div className="mx-auto max-w-5xl pt-4">
      <Link href={c ? `/categoria/${c.slug}` : "/"} className="inline-flex items-center gap-1 text-sm text-white/50 hover:text-white">
        <ChevronLeft className="h-4 w-4" /> {c?.nome ?? "Voltar"}
      </Link>
      <div className="mt-4 grid gap-6 md:grid-cols-2">
        <div className="vidro h-fit rounded-[2rem] p-3">
          <ImagemProduto produto={p} categoriaSlug={c?.slug} grande className="rounded-3xl" />
          {p.imagem_url && p.imagem_credito && (
            <a
              href={p.imagem_credito_url ?? undefined}
              target="_blank"
              rel="noreferrer"
              className="mt-2 block text-center text-[11px] text-white/30 hover:text-white/60"
            >
              Foto: {p.imagem_credito}
            </a>
          )}
        </div>
        <div className="vidro flex flex-col rounded-[2rem] p-6">
          {p.marca && <p className="text-xs font-medium uppercase tracking-[0.18em] text-white/40">{p.marca}</p>}
          <h1 className="mt-2 font-display text-3xl font-semibold leading-tight tracking-tight">{p.nome}</h1>
          <div className="mt-5 flex items-baseline gap-3">
            <span className="font-display text-4xl font-semibold tracking-tight">{reais(precoFinal(p))}</span>
            {p.preco_promocional != null && <span className="text-white/35 line-through">{reais(p.preco)}</span>}
          </div>
          {p.promocao && (
            <p className="mt-3 rounded-2xl bg-marca/10 px-3 py-2 text-sm text-marca">
              Promoção: {reais(p.promocao.preco)} nas próximas {p.promocao.restantes} unidades
              {p.promocao.fim && ` até ${new Date(p.promocao.fim).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", timeZone: "America/Sao_Paulo" })}`}. Depois volta para {reais(p.preco)}.
            </p>
          )}
          <p className={`mt-1.5 flex items-center gap-1.5 text-sm ${p.estoque > 0 ? "text-emerald-300/90" : "text-red-300"}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${p.estoque > 0 ? "bg-emerald-400" : "bg-red-400"}`} />
            {p.estoque > 0 ? `${p.estoque} em estoque agora` : "Esgotado no momento"}
          </p>
          <AdicionarAoCarrinho produto={p} />
          {tecnica.length > 0 && (
            <section className="mt-6" aria-labelledby="ficha-tecnica">
              <h2 id="ficha-tecnica" className="text-xs font-medium uppercase tracking-[0.18em] text-white/40">
                Ficha técnica
              </h2>
              <dl className="mt-2 divide-y divide-white/[0.06] text-sm">
                {tecnica.map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4 py-2.5">
                    <dt className="text-white/45">{k}</dt>
                    <dd className="text-right first-letter:uppercase">{v}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
          {ficha.length > 0 && (
            <dl className="mt-auto divide-y divide-white/[0.06] pt-6 text-sm">
              {ficha.map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 py-2.5">
                  <dt className="text-white/45">{k}</dt>
                  <dd className="text-right first-letter:uppercase">{v}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </div>
    </div>
  );
}
