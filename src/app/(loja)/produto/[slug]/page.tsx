import Link from "next/link";
import { notFound } from "next/navigation";
import { ImagemProduto } from "@/components/imagem-produto";
import { AdicionarAoCarrinho } from "./adicionar";
import { carregarVitrine } from "@/lib/catalogo";
import { reais, volume } from "@/lib/formatar";
import { precoFinal, temAlcool } from "@/lib/tipos";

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

  const ficha = [
    ["Marca", p.marca],
    ["Volume", volume(p.volume_ml)],
    ["Teor alcoólico", temAlcool(p) ? `${p.teor_alcoolico!.toLocaleString("pt-BR")}%` : "Sem álcool"],
    ["Embalagem", p.embalagem],
    ["Retornável", p.retornavel ? "Sim — traga o casco para pagar menos" : null],
  ].filter(([, v]) => v);

  return (
    <div className="mx-auto max-w-3xl">
      <Link href={c ? `/#${c.slug}` : "/"} className="text-sm text-suave">
        ← {c?.nome ?? "Voltar"}
      </Link>
      <div className="mt-3 grid gap-6 sm:grid-cols-2">
        <ImagemProduto produto={p} categoriaSlug={c?.slug} icone={c?.icone} className="rounded-3xl" />
        <div>
          <h1 className="text-2xl font-bold">{p.nome}</h1>
          <div className="mt-3">
            {p.preco_promocional != null && <span className="mr-2 text-suave line-through">{reais(p.preco)}</span>}
            <span className="text-3xl font-black text-marca">{reais(precoFinal(p))}</span>
          </div>
          <p className={`mt-1 text-sm ${p.estoque > 0 ? "text-emerald-400" : "text-red-400"}`}>
            {p.estoque > 0 ? `${p.estoque} em estoque agora` : "Esgotado no momento"}
          </p>
          <AdicionarAoCarrinho produto={p} />
          <dl className="mt-6 divide-y divide-borda rounded-2xl border border-borda bg-superficie text-sm">
            {ficha.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 px-4 py-3">
                <dt className="text-suave">{k}</dt>
                <dd className="text-right">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </div>
  );
}
