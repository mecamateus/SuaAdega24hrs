"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCarrinho } from "@/lib/carrinho";
import { reais } from "@/lib/formatar";

export function BotaoCarrinho() {
  const { totalItens } = useCarrinho();
  return (
    <Link href="/carrinho" className="relative rounded-full border border-borda px-3 py-2 text-sm font-semibold" aria-label="Carrinho">
      🛒
      {totalItens > 0 && (
        <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-marca px-1 text-[11px] font-bold text-fundo">
          {totalItens}
        </span>
      )}
    </Link>
  );
}

/** Barra fixa no rodapé do celular com o total do carrinho */
export function BarraCarrinho() {
  const { totalItens, subtotal } = useCarrinho();
  const rota = usePathname();
  if (totalItens === 0 || rota === "/carrinho") return null;
  return (
    <div className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-borda bg-fundo/95 p-3 backdrop-blur sm:hidden">
      <Link href="/carrinho" className="flex items-center justify-between rounded-full bg-marca px-5 py-3 font-bold text-fundo">
        <span>Ver carrinho ({totalItens})</span>
        <span>{reais(subtotal)}</span>
      </Link>
    </div>
  );
}
