"use client";
import { useState, useTransition } from "react";
import { avancarPedido, cancelarPedido } from "@/app/actions/gestao";
import type { StatusPedido } from "@/lib/tipos";

const BOTAO: Partial<Record<StatusPedido, string>> = { pendente: "Aceitar", confirmado: "Separar", em_preparo: "Pronto" };

export function AcoesPedido({ id, status, tipoEntrega, aguardandoPagamento }: { id: string; status: StatusPedido; tipoEntrega: "retirada" | "entrega"; aguardandoPagamento: boolean }) {
  const [pendente, iniciar] = useTransition();
  const [erro, setErro] = useState<string | null>(null);
  const rotulo = status === "pronto" ? (tipoEntrega === "retirada" ? "Entregue" : "Saiu p/ entrega") : status === "em_rota" ? "Entregue" : BOTAO[status];
  if (["entregue", "cancelado"].includes(status)) return null;
  if (aguardandoPagamento) return <span className="text-xs text-orange-300">aguardando pagamento</span>;

  const rodar = (fn: () => Promise<{ ok: boolean; erro?: string }>) =>
    iniciar(async () => {
      setErro(null);
      const r = await fn();
      if (!r.ok) setErro(r.erro ?? "Erro");
    });

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex gap-2">
        <button
          disabled={pendente}
          onClick={() => confirm("Cancelar este pedido e devolver os itens ao estoque?") && rodar(() => cancelarPedido(id))}
          className="rounded-full border border-white/10 px-3 py-1.5 text-xs text-white/70 hover:text-white"
        >
          Cancelar
        </button>
        {rotulo && (
          <button
            disabled={pendente}
            onClick={() => rodar(() => avancarPedido(id, status, tipoEntrega))}
            className="rounded-full bg-marca px-4 py-1.5 text-xs font-semibold text-black disabled:opacity-50"
          >
            {pendente ? "…" : rotulo}
          </button>
        )}
      </div>
      {erro && <span className="text-xs text-red-400">{erro}</span>}
    </div>
  );
}
