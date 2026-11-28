"use client";
import { useRouter } from "next/navigation";
import { useEffect, useTransition } from "react";
import { avancarPedido, cancelarPedido } from "@/app/actions/gestao";
import { supabaseNavegador } from "@/lib/supabase/client";
import type { StatusPedido } from "@/lib/tipos";

const BOTAO: Partial<Record<StatusPedido, string>> = {
  pendente: "Aceitar",
  confirmado: "Separar",
  em_preparo: "Pronto",
};

export function AcoesPedido({ id, status, tipoEntrega }: { id: string; status: StatusPedido; tipoEntrega: "retirada" | "entrega" }) {
  const [pendente, iniciar] = useTransition();
  const rotulo = status === "pronto" && tipoEntrega === "retirada" ? "Entregue" : BOTAO[status];

  const rodar = (fn: () => Promise<{ ok: boolean; erro?: string }>) =>
    iniciar(async () => {
      const r = await fn();
      if (!r.ok) alert(r.erro);
    });

  return (
    <div className="flex gap-2">
      {status !== "em_rota" && (
        <button
          disabled={pendente}
          onClick={() => confirm("Cancelar este pedido e devolver ao estoque?") && rodar(() => cancelarPedido(id))}
          className="rounded-full border border-borda px-3 py-1.5 text-xs"
        >
          Cancelar
        </button>
      )}
      {rotulo && (
        <button
          disabled={pendente}
          onClick={() => rodar(() => avancarPedido(id, status, tipoEntrega))}
          className="rounded-full bg-marca px-4 py-1.5 text-xs font-bold text-fundo disabled:opacity-50"
        >
          {pendente ? "…" : rotulo}
        </button>
      )}
      {status === "pronto" && tipoEntrega === "entrega" && <span className="text-xs text-suave">aguardando entregador</span>}
    </div>
  );
}

/** Recarrega a fila quando entra ou muda um pedido (Supabase Realtime) */
export function AtualizarAoVivo() {
  const router = useRouter();
  useEffect(() => {
    const sb = supabaseNavegador();
    if (!sb) return;
    const canal = sb
      .channel("fila-pedidos")
      .on("postgres_changes", { event: "*", schema: "public", table: "pedidos" }, () => router.refresh())
      .subscribe();
    return () => {
      sb.removeChannel(canal);
    };
  }, [router]);
  return <span className="flex items-center gap-1 text-xs text-emerald-400"><span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" /> ao vivo</span>;
}
