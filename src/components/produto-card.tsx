"use client";
import Link from "next/link";
import { Plus, Snowflake } from "lucide-react";
import { ImagemProduto } from "./imagem-produto";
import { Stepper } from "./loja/gaveta-carrinho";
import { useCarrinho } from "@/lib/carrinho";
import { reais } from "@/lib/formatar";
import { avisoPromocao, precoFinal, type Produto } from "@/lib/tipos";

export function ProdutoCard({ produto, categoriaSlug }: { produto: Produto; categoriaSlug?: string }) {
  const { itens, adicionar, alterar } = useCarrinho();
  const gelada = produto.vende_gelada;
  const noCarrinho = itens.find((i) => i.produto_id === produto.id && i.gelada === gelada)?.quantidade ?? 0;
  const esgotado = produto.estoque <= 0;
  const ultimas = !esgotado && produto.estoque <= produto.estoque_minimo;
  const desconto = produto.preco_promocional != null ? Math.round((1 - produto.preco_promocional / produto.preco) * 100) : 0;

  return (
    <article className={`vidro group flex flex-col rounded-3xl p-2.5 transition duration-300 hover:-translate-y-0.5 hover:border-white/15 ${esgotado ? "opacity-50" : ""}`}>
      <Link href={`/produto/${produto.slug}`} className="relative block">
        <ImagemProduto produto={produto} categoriaSlug={categoriaSlug} />
        <div className="absolute inset-x-2 top-2 flex justify-between">
          {desconto > 0 ? <span className="rounded-full bg-marca px-2 py-0.5 text-[10px] font-bold text-black">-{desconto}%</span> : <span />}
          {gelada && (
            <span className="flex items-center gap-1 rounded-full bg-stone-900/75 px-2 py-0.5 text-[10px] font-medium text-sky-200 backdrop-blur">
              <Snowflake className="h-3 w-3" /> gelada
            </span>
          )}
        </div>
      </Link>

      <div className="flex flex-1 flex-col px-1.5 pb-1 pt-3">
        <Link href={`/produto/${produto.slug}`} className="line-clamp-2 min-h-10 text-[13.5px] leading-5 text-white/85 hover:text-white">
          {produto.nome}
        </Link>
        <div className="mt-3 flex items-end justify-between gap-2">
          <div className="leading-tight">
            {produto.preco_promocional != null && <div className="text-[11px] text-white/35 line-through">{reais(produto.preco)}</div>}
            <div className="font-display text-lg font-semibold tracking-tight">{reais(precoFinal(produto))}</div>
            {avisoPromocao(produto.promocao) && !esgotado ? (
              <div className="text-[10px] text-marca/90">{avisoPromocao(produto.promocao)}</div>
            ) : (
              ultimas && <div className="text-[10px] text-orange-300/90">Últimas {produto.estoque}</div>
            )}
            {esgotado && <div className="text-[10px] text-white/50">Esgotado</div>}
          </div>
          {noCarrinho > 0 ? (
            <Stepper valor={noCarrinho} max={produto.estoque} onMudar={(q) => alterar(produto.id, gelada, q)} />
          ) : (
            <button
              onClick={() => adicionar({ produto_id: produto.id, nome: produto.nome, preco: precoFinal(produto), gelada })}
              disabled={esgotado}
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white text-black transition hover:bg-marca active:scale-90 disabled:bg-white/10 disabled:text-white/30"
              aria-label={`Adicionar ${produto.nome}`}
            >
              <Plus className="h-4 w-4" strokeWidth={2.5} />
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
