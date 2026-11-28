"use client";
import { useTransition } from "react";
import { alternarFilialAtiva } from "@/app/actions/gestao";

export function AlternarFilial({ id, ativo }: { id: string; ativo: boolean }) {
  const [pendente, iniciar] = useTransition();
  return (
    <button
      disabled={pendente}
      onClick={() => (ativo ? confirm("Desativar a filial? A loja online dela sai do ar.") : true) && iniciar(async () => void (await alternarFilialAtiva(id, !ativo)))}
      className={`rounded-full px-3 py-1 text-xs ${ativo ? "border border-white/10 text-white/70 hover:text-white" : "bg-emerald-400 font-semibold text-black"}`}
    >
      {pendente ? "…" : ativo ? "Desativar" : "Reativar"}
    </button>
  );
}
