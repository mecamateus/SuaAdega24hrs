import { ProdutoCard } from "@/components/produto-card";
import { carregarVitrine } from "@/lib/catalogo";
import { reais } from "@/lib/formatar";

export const dynamic = "force-dynamic"; // estoque muda o tempo todo

export default async function Home() {
  const { adega, categorias, produtos } = await carregarVitrine();
  const porCategoria = new Map(categorias.map((c) => [c.id, c]));
  const destaques = produtos.filter((p) => p.destaque && p.estoque > 0);

  return (
    <>
      <section className="rounded-3xl bg-gradient-to-br from-marca/25 via-superficie to-superficie p-5 sm:p-8">
        <h1 className="text-2xl font-black leading-tight sm:text-4xl">
          Bebida gelada <span className="text-marca">a qualquer hora.</span>
        </h1>
        <p className="mt-2 max-w-md text-sm text-suave sm:text-base">
          Entrega rápida{adega.taxa_entrega > 0 ? ` por ${reais(adega.taxa_entrega)}` : " grátis"} ou retire no balcão.
          {adega.pedido_minimo > 0 && ` Pedido mínimo ${reais(adega.pedido_minimo)}.`}
        </p>
      </section>

      <nav className="scroll-x -mx-4 mt-4 flex gap-2 overflow-x-auto px-4 py-1" aria-label="Categorias">
        {categorias.map((c) => (
          <a key={c.id} href={`#${c.slug}`} className="whitespace-nowrap rounded-full border border-borda bg-superficie px-4 py-2 text-sm">
            {c.icone} {c.nome}
          </a>
        ))}
      </nav>

      {destaques.length > 0 && (
        <section className="mt-6">
          <h2 className="mb-3 text-lg font-bold">🔥 Mais pedidos</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {destaques.map((p) => {
              const c = p.categoria_id ? porCategoria.get(p.categoria_id) : undefined;
              return <ProdutoCard key={p.id} produto={p} categoriaSlug={c?.slug} icone={c?.icone} />;
            })}
          </div>
        </section>
      )}

      {categorias.map((c) => {
        const lista = produtos.filter((p) => p.categoria_id === c.id);
        if (!lista.length) return null;
        return (
          <section key={c.id} id={c.slug} className="mt-8 scroll-mt-20">
            <h2 className="mb-3 text-lg font-bold">
              {c.icone} {c.nome}
            </h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {lista.map((p) => (
                <ProdutoCard key={p.id} produto={p} categoriaSlug={c.slug} icone={c.icone} />
              ))}
            </div>
          </section>
        );
      })}
    </>
  );
}
