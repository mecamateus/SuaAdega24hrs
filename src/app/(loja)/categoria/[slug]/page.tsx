import { notFound } from "next/navigation";
import { COR_CATEGORIA, IconeCategoria } from "@/components/icone-categoria";
import { GradeProdutos } from "@/components/loja/grade";
import { carregarVitrine } from "@/lib/catalogo";

export const dynamic = "force-dynamic";

export async function generateMetadata(props: PageProps<"/categoria/[slug]">) {
  const { slug } = await props.params;
  const { categorias } = await carregarVitrine();
  return { title: categorias.find((c) => c.slug === slug)?.nome ?? "Categoria" };
}

export default async function CategoriaPage(props: PageProps<"/categoria/[slug]">) {
  const { slug } = await props.params;
  const { categorias, produtos } = await carregarVitrine();
  const c = categorias.find((x) => x.slug === slug);
  if (!c) notFound();
  // disponíveis primeiro
  const lista = produtos.filter((p) => p.categoria_id === c.id).sort((a, b) => Number(b.estoque > 0) - Number(a.estoque > 0));
  const cor = COR_CATEGORIA[c.slug] ?? "#a8a29e";

  return (
    <div className="pt-4">
      <header className="mb-6 flex items-center gap-4">
        <span className="grid h-14 w-14 place-items-center rounded-2xl" style={{ color: cor, background: `${cor}1f`, boxShadow: `0 0 40px -10px ${cor}` }}>
          <IconeCategoria slug={c.slug} className="h-6 w-6" />
        </span>
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight">{c.nome}</h1>
          <p className="text-sm text-white/45">{lista.length} produtos</p>
        </div>
      </header>
      {lista.length ? <GradeProdutos produtos={lista} categorias={categorias} /> : <p className="text-white/50">Nenhum produto nesta categoria ainda.</p>}
    </div>
  );
}
