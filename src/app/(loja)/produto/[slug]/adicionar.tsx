"use client";
import { useState } from "react";
import { Check, Snowflake, Sun } from "lucide-react";
import { Stepper } from "@/components/loja/gaveta-carrinho";
import { useCarrinho } from "@/lib/carrinho";
import { precoFinal, type Produto } from "@/lib/tipos";

export function AdicionarAoCarrinho({ produto }: { produto: Produto }) {
  const { adicionar } = useCarrinho();
  const [qtd, setQtd] = useState(1);
  const [gelada, setGelada] = useState(produto.vende_gelada);
  const [ok, setOk] = useState(false);
  const max = produto.estoque;

  if (max <= 0) return null;

  return (
    <div className="mt-6 space-y-3">
      {produto.vende_gelada && (
        <div className="grid grid-cols-2 gap-2 rounded-2xl bg-white/[0.04] p-1 text-sm">
          {[
            { v: true, rotulo: "Gelada", icone: Snowflake },
            { v: false, rotulo: "Natural", icone: Sun },
          ].map((o) => (
            <button
              key={o.rotulo}
              onClick={() => setGelada(o.v)}
              className={`flex items-center justify-center gap-2 rounded-xl py-2.5 transition ${
                gelada === o.v ? "bg-white/10 text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.08)]" : "text-white/50 hover:text-white"
              }`}
            >
              <o.icone className={`h-4 w-4 ${o.v && gelada ? "text-gelado" : ""}`} /> {o.rotulo}
            </button>
          ))}
        </div>
      )}
      <div className="flex gap-3">
        <div className="flex items-center">
          <Stepper valor={qtd} max={max} onMudar={(v) => setQtd(Math.max(1, Math.min(max, v)))} />
        </div>
        <button
          onClick={() => {
            adicionar({ produto_id: produto.id, nome: produto.nome, preco: precoFinal(produto), gelada }, qtd);
            setOk(true);
            setTimeout(() => setOk(false), 1400);
          }}
          className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-marca py-3.5 font-semibold text-black transition hover:bg-marca-forte active:scale-[0.98]"
        >
          {ok ? (
            <>
              <Check className="h-5 w-5" /> Adicionado
            </>
          ) : (
            "Adicionar ao carrinho"
          )}
        </button>
      </div>
    </div>
  );
}
