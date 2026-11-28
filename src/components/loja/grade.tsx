import { ProdutoCard } from "../produto-card";
import type { Categoria, Produto } from "@/lib/tipos";

export function GradeProdutos({ produtos, categorias }: { produtos: Produto[]; categorias: Categoria[] }) {
  const slug = new Map(categorias.map((c) => [c.id, c.slug]));
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
      {produtos.map((p) => (
        <ProdutoCard key={p.id} produto={p} categoriaSlug={p.categoria_id ? slug.get(p.categoria_id) : undefined} />
      ))}
    </div>
  );
}

export function TituloSecao({ children, acao }: { children: React.ReactNode; acao?: React.ReactNode }) {
  return (
    <div className="mb-4 flex items-end justify-between gap-4">
      <h2 className="font-display text-xl font-semibold tracking-tight sm:text-2xl">{children}</h2>
      {acao}
    </div>
  );
}
