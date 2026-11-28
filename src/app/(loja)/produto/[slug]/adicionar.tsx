"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useCarrinho } from "@/lib/carrinho";
import { precoFinal, type Produto } from "@/lib/tipos";

export function AdicionarAoCarrinho({ produto }: { produto: Produto }) {
  const { adicionar } = useCarrinho();
  const router = useRouter();
  const [qtd, setQtd] = useState(1);
  const [gelada, setGelada] = useState(produto.vende_gelada);
  const max = produto.estoque;

  if (max <= 0) return null;

  return (
    <div className="mt-5 space-y-3">
      {produto.vende_gelada && (
        <div className="grid grid-cols-2 gap-2 text-sm">
          {[true, false].map((g) => (
            <button
              key={String(g)}
              onClick={() => setGelada(g)}
              className={`rounded-xl border py-2.5 ${gelada === g ? "border-gelado bg-gelado/10 text-gelado" : "border-borda"}`}
            >
              {g ? "❄ Gelada" : "Natural"}
            </button>
          ))}
        </div>
      )}
      <div className="flex gap-3">
        <div className="flex items-center rounded-full border border-borda">
          <button className="h-12 w-12 text-xl" onClick={() => setQtd((q) => Math.max(1, q - 1))} aria-label="Menos">
            −
          </button>
          <span className="w-8 text-center font-bold">{qtd}</span>
          <button className="h-12 w-12 text-xl" onClick={() => setQtd((q) => Math.min(max, q + 1))} aria-label="Mais">
            +
          </button>
        </div>
        <button
          onClick={() => {
            adicionar({ produto_id: produto.id, nome: produto.nome, preco: precoFinal(produto), gelada }, qtd);
            router.push("/carrinho");
          }}
          className="flex-1 rounded-full bg-marca font-bold text-fundo active:scale-[0.98]"
        >
          Adicionar
        </button>
      </div>
    </div>
  );
}
