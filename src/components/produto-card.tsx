"use client";
import Link from "next/link";
import { useState } from "react";
import { ImagemProduto } from "./imagem-produto";
import { useCarrinho } from "@/lib/carrinho";
import { reais } from "@/lib/formatar";
import { precoFinal, type Produto } from "@/lib/tipos";

export function ProdutoCard({
  produto,
  categoriaSlug,
  icone,
}: {
  produto: Produto;
  categoriaSlug?: string;
  icone?: string | null;
}) {
  const { adicionar } = useCarrinho();
  const [ok, setOk] = useState(false);
  const esgotado = produto.estoque <= 0;
  const ultimas = !esgotado && produto.estoque <= produto.estoque_minimo;

  function comprar() {
    adicionar({ produto_id: produto.id, nome: produto.nome, preco: precoFinal(produto), gelada: produto.vende_gelada });
    setOk(true);
    setTimeout(() => setOk(false), 900);
  }

  return (
    <article className="flex flex-col gap-2 rounded-2xl border border-borda bg-superficie p-2.5">
      <Link href={`/produto/${produto.slug}`} className="relative block">
        <ImagemProduto produto={produto} categoriaSlug={categoriaSlug} icone={icone} />
        {produto.preco_promocional != null && (
          <span className="absolute left-2 top-2 rounded-full bg-marca px-2 py-0.5 text-[11px] font-bold text-fundo">OFERTA</span>
        )}
        {produto.vende_gelada && (
          <span className="absolute right-2 top-2 rounded-full bg-gelado/20 px-2 py-0.5 text-[11px] font-semibold text-gelado">❄ gelada</span>
        )}
      </Link>
      <Link href={`/produto/${produto.slug}`} className="line-clamp-2 min-h-10 text-sm leading-5">
        {produto.nome}
      </Link>
      <div className="mt-auto flex items-end justify-between gap-2">
        <div className="leading-tight">
          {produto.preco_promocional != null && <div className="text-xs text-suave line-through">{reais(produto.preco)}</div>}
          <div className="font-bold text-marca">{reais(precoFinal(produto))}</div>
          {ultimas && <div className="text-[11px] text-orange-400">Últimas {produto.estoque} un.</div>}
        </div>
        <button
          onClick={comprar}
          disabled={esgotado}
          className="h-10 min-w-10 rounded-full bg-marca px-3 text-lg font-bold text-fundo transition active:scale-95 disabled:bg-borda disabled:text-sm disabled:text-suave"
          aria-label={`Adicionar ${produto.nome}`}
        >
          {esgotado ? "Esgotado" : ok ? "✓" : "+"}
        </button>
      </div>
    </article>
  );
}
