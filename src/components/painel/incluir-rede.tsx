"use client";
import { useState, useTransition } from "react";
import { Network } from "lucide-react";
import { incluirProdutoNaRede } from "@/app/actions/gestao";

/** Botão da matriz: leva o produto local de uma filial para o catálogo de todas */
export function IncluirNaRede({ produtoId, nome, compacto = false }: { produtoId: string; nome: string; compacto?: boolean }) {
  const [pendente, iniciar] = useTransition();
  const [erro, setErro] = useState<string | null>(null);
  return (
    <span className="inline-flex items-center gap-2">
      <button
        disabled={pendente}
        title="Incluir no catálogo de todas as filiais"
        onClick={() =>
          confirm(`Incluir "${nome}" no catálogo de todas as filiais?\n\nEle passa a aparecer na loja online de todas; o estoque das outras filiais começa zerado.`) &&
          iniciar(async () => {
            const r = await incluirProdutoNaRede(produtoId);
            setErro(r.ok ? null : r.erro);
          })
        }
        className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-marca/40 bg-marca/10 font-medium text-marca transition hover:bg-marca/20 disabled:opacity-50 ${compacto ? "px-2 py-0.5 text-[10px]" : "px-3 py-1 text-xs"}`}
      >
        <Network className={compacto ? "h-3 w-3" : "h-3.5 w-3.5"} /> {pendente ? "Incluindo…" : "Incluir em todas as filiais"}
      </button>
      {erro && <span className="text-xs text-red-400">{erro}</span>}
    </span>
  );
}
