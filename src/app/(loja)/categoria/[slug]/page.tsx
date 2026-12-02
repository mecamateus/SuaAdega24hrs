import Link from "next/link";
import { notFound } from "next/navigation";
import { X } from "lucide-react";
import { COR_CATEGORIA, IconeCategoria } from "@/components/icone-categoria";
import { GradeProdutos } from "@/components/loja/grade";
import { carregarVitrine } from "@/lib/catalogo";
import { facetasDaCategoria, slugsPorFicha, type Ficha } from "@/lib/ficha";

export const dynamic = "force-dynamic";

export async function generateMetadata(props: PageProps<"/categoria/[slug]">) {
  const { slug } = await props.params;
  const { categorias } = await carregarVitrine();
  return { title: categorias.find((c) => c.slug === slug)?.nome ?? "Categoria" };
}

export default async function CategoriaPage(props: PageProps<"/categoria/[slug]">) {
  const { slug } = await props.params;
  const { f } = await props.searchParams;
  const { categorias, produtos } = await carregarVitrine();
  const c = categorias.find((x) => x.slug === slug);
  if (!c) notFound();

  // filtro pela ficha documental (JSONB): ?f={"pais":"Chile"} vira "ficha @> {...}" no banco
  let filtro: Ficha | null = null;
  try {
    const bruto = typeof f === "string" ? JSON.parse(f) : null;
    if (bruto && typeof bruto === "object" && !Array.isArray(bruto)) filtro = bruto;
  } catch {}
  const [facetas, permitidos] = await Promise.all([facetasDaCategoria(c.slug), filtro ? slugsPorFicha(filtro, c.slug) : null]);
  const filtroAtual = filtro ? JSON.stringify(filtro) : null;

  // disponíveis primeiro
  const lista = produtos
    .filter((p) => p.categoria_id === c.id && (!permitidos || permitidos.has(p.slug)))
    .sort((a, b) => Number(b.estoque > 0) - Number(a.estoque > 0));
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
      {facetas.length > 0 && (
        <nav aria-label="Filtrar pela ficha técnica" className="mb-6 space-y-2">
          {facetas.map((fa) => (
            <div key={fa.chave} className="flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
              <span className="shrink-0 text-xs text-white/40">{fa.rotulo}</span>
              {fa.valores.map((v) => {
                const ativo = v.filtro === filtroAtual;
                return (
                  <Link
                    key={v.filtro}
                    href={ativo ? `/categoria/${c.slug}` : `/categoria/${c.slug}?f=${encodeURIComponent(v.filtro)}`}
                    scroll={false}
                    aria-pressed={ativo}
                    className={`flex shrink-0 items-center gap-1 rounded-full px-3 py-1 text-xs transition ${
                      ativo ? "bg-marca text-black" : "vidro-leve text-white/75 hover:text-white"
                    }`}
                  >
                    {v.valor}
                    {ativo ? <X className="h-3 w-3" /> : <span className="text-white/35">{v.total}</span>}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
      )}
      {lista.length ? <GradeProdutos produtos={lista} categorias={categorias} /> : <p className="text-white/50">{filtro ? "Nenhum produto com essa característica nesta loja." : "Nenhum produto nesta categoria ainda."}</p>}
    </div>
  );
}
