"use client";
import Link from "next/link";
import { useEffect } from "react";
import { Minus, Plus, ShoppingBag, Snowflake, X } from "lucide-react";
import { useCarrinho } from "@/lib/carrinho";
import { reais } from "@/lib/formatar";
import type { Adega } from "@/lib/tipos";

export function GavetaCarrinho({ adega, onFechar }: { adega: Adega; onFechar: () => void }) {
  const { itens, alterar, subtotal } = useCarrinho();
  const falta = Math.max(0, adega.pedido_minimo - subtotal);

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onFechar();
    window.addEventListener("keydown", esc);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", esc);
      document.body.style.overflow = "";
    };
  }, [onFechar]);

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Carrinho">
      <button className="anim-surgir absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onFechar} aria-label="Fechar carrinho" />
      <div className="anim-direita absolute inset-y-0 right-0 flex w-full max-w-md p-3">
        <div className="vidro flex w-full flex-col rounded-3xl bg-stone-950/70">
          <header className="flex items-center justify-between p-5 pb-3">
            <h2 className="font-display text-xl font-semibold">Seu carrinho</h2>
            <button onClick={onFechar} className="grid h-9 w-9 place-items-center rounded-full hover:bg-white/10" aria-label="Fechar">
              <X className="h-5 w-5" />
            </button>
          </header>

          {itens.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center text-white/50">
              <div className="grid h-16 w-16 place-items-center rounded-full bg-white/5">
                <ShoppingBag className="h-7 w-7" />
              </div>
              <p>Seu carrinho está vazio.</p>
              <button onClick={onFechar} className="text-sm text-marca hover:underline">
                Continuar comprando
              </button>
            </div>
          ) : (
            <>
              <ul className="scroll-fino flex-1 space-y-2 overflow-y-auto px-4">
                {itens.map((i) => (
                  <li key={i.produto_id + i.gelada} className="vidro-leve flex items-center gap-3 rounded-2xl p-3">
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm">{i.nome}</div>
                      <div className="mt-0.5 flex items-center gap-2 text-xs text-white/45">
                        {reais(i.preco)}
                        {i.gelada && (
                          <span className="flex items-center gap-1 text-gelado">
                            <Snowflake className="h-3 w-3" /> gelada
                          </span>
                        )}
                      </div>
                    </div>
                    <Stepper valor={i.quantidade} onMudar={(q) => alterar(i.produto_id, i.gelada, q)} />
                  </li>
                ))}
              </ul>
              <footer className="space-y-3 p-5">
                {falta > 0 && (
                  <div>
                    <div className="mb-1.5 flex justify-between text-xs text-white/50">
                      <span>Pedido mínimo para entrega</span>
                      <span>faltam {reais(falta)}</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                      <div className="h-full rounded-full bg-marca transition-all" style={{ width: `${Math.min(100, (subtotal / adega.pedido_minimo) * 100)}%` }} />
                    </div>
                  </div>
                )}
                <div className="flex items-baseline justify-between">
                  <span className="text-white/60">Subtotal</span>
                  <span className="font-display text-2xl font-semibold">{reais(subtotal)}</span>
                </div>
                <Link
                  href="/carrinho"
                  onClick={onFechar}
                  className="block rounded-2xl bg-marca py-3.5 text-center font-semibold text-black transition hover:bg-marca-forte"
                >
                  Finalizar pedido
                </Link>
              </footer>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export function Stepper({ valor, onMudar, max }: { valor: number; onMudar: (v: number) => void; max?: number }) {
  return (
    <div className="flex items-center rounded-full bg-white/[0.06] p-0.5">
      <button onClick={() => onMudar(valor - 1)} className="grid h-8 w-8 place-items-center rounded-full hover:bg-white/10" aria-label="Diminuir">
        <Minus className="h-3.5 w-3.5" />
      </button>
      <span className="w-6 text-center text-sm font-semibold tabular-nums">{valor}</span>
      <button
        onClick={() => onMudar(valor + 1)}
        disabled={max != null && valor >= max}
        className="grid h-8 w-8 place-items-center rounded-full hover:bg-white/10 disabled:opacity-30"
        aria-label="Aumentar"
      >
        <Plus className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
