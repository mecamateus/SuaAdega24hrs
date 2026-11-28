import Link from "next/link";
import { ArrowRight, Clock, Snowflake, Truck } from "lucide-react";
import { COR_CATEGORIA, IconeCategoria } from "@/components/icone-categoria";
import { GradeProdutos, TituloSecao } from "@/components/loja/grade";
import { carregarVitrine } from "@/lib/catalogo";
import { reais } from "@/lib/formatar";

export const dynamic = "force-dynamic"; // estoque muda o tempo todo

export default async function Home() {
  const { adega, categorias, produtos } = await carregarVitrine();
  const destaques = produtos.filter((p) => p.destaque && p.estoque > 0);
  const ofertas = produtos.filter((p) => p.preco_promocional != null && p.estoque > 0);

  const beneficios = [
    { icone: Clock, titulo: "24 horas", texto: "todos os dias" },
    { icone: Truck, titulo: adega.taxa_entrega > 0 ? `Entrega ${reais(adega.taxa_entrega)}` : "Entrega grátis", texto: "ou retire no balcão" },
    { icone: Snowflake, titulo: "Trincando", texto: "escolha gelada ou natural" },
  ];

  return (
    <div className="space-y-12 pt-4">
      <section className="vidro relative overflow-hidden rounded-[2rem] p-6 sm:p-10">
        <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-marca/25 blur-3xl" />
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-marca">{adega.nome}</p>
        <h1 className="mt-3 max-w-xl font-display text-4xl font-semibold leading-[1.05] tracking-tight sm:text-6xl">
          Bebida gelada,
          <br />
          <span className="text-white/45">a qualquer hora.</span>
        </h1>
        <div className="mt-8 flex flex-wrap gap-2.5">
          {beneficios.map((b) => (
            <div key={b.titulo} className="vidro-leve flex items-center gap-3 rounded-2xl py-2.5 pl-2.5 pr-4">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/[0.06] text-marca">
                <b.icone className="h-4 w-4" />
              </span>
              <div className="leading-tight">
                <div className="text-sm font-medium">{b.titulo}</div>
                <div className="text-[11px] text-white/45">{b.texto}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <TituloSecao>Categorias</TituloSecao>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {categorias.map((c) => {
            const cor = COR_CATEGORIA[c.slug] ?? "#a8a29e";
            return (
              <Link
                key={c.id}
                href={`/categoria/${c.slug}`}
                className="vidro group flex items-center gap-3 rounded-2xl p-3 transition hover:-translate-y-0.5 hover:border-white/15"
              >
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl" style={{ color: cor, background: `${cor}1f` }}>
                  <IconeCategoria slug={c.slug} className="h-5 w-5" />
                </span>
                <span className="text-sm leading-tight text-white/80 group-hover:text-white">{c.nome}</span>
              </Link>
            );
          })}
        </div>
      </section>

      {ofertas.length > 0 && (
        <section>
          <TituloSecao>Ofertas</TituloSecao>
          <GradeProdutos produtos={ofertas} categorias={categorias} />
        </section>
      )}

      {destaques.length > 0 && (
        <section>
          <TituloSecao>Mais pedidos</TituloSecao>
          <GradeProdutos produtos={destaques} categorias={categorias} />
        </section>
      )}

      {categorias.slice(0, 3).map((c) => {
        const lista = produtos.filter((p) => p.categoria_id === c.id).slice(0, 5);
        if (!lista.length) return null;
        return (
          <section key={c.id}>
            <TituloSecao
              acao={
                <Link href={`/categoria/${c.slug}`} className="flex items-center gap-1 text-sm text-white/50 hover:text-white">
                  Ver tudo <ArrowRight className="h-4 w-4" />
                </Link>
              }
            >
              {c.nome}
            </TituloSecao>
            <GradeProdutos produtos={lista} categorias={categorias} />
          </section>
        );
      })}
    </div>
  );
}
