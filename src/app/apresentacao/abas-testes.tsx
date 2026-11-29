"use client";
import { useState, type ReactNode } from "react";
import { AbasCodigo, type CardCodigo } from "./abas-codigo";

export type GrupoTela = { id: string; titulo: string; ferramenta: string; quando?: string; total: number; passaram: number; icone: ReactNode; cards: CardCodigo[] };

/** Três suítes (banco, API, front). Cada teste é um card; clicar mostra o código do teste. */
export function AbasTestes({ grupos }: { grupos: GrupoTela[] }) {
  const [ativo, setAtivo] = useState(grupos[0].id);
  const g = grupos.find((x) => x.id === ativo) ?? grupos[0];
  return (
    <div>
      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        {grupos.map((x) => {
          const sel = x.id === g.id;
          const tudoOk = x.total > 0 && x.passaram === x.total;
          return (
            <button
              key={x.id}
              type="button"
              onClick={() => setAtivo(x.id)}
              aria-pressed={sel}
              className={`flex items-center gap-4 rounded-3xl border px-5 py-4 text-left transition ${
                sel ? "border-marca/50 bg-marca/10" : "border-white/10 bg-white/[0.03] hover:bg-white/[0.06]"
              }`}
            >
              <span className={sel ? "text-marca" : "text-white/70"}>{x.icone}</span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{x.titulo}</span>
                <span className="block truncate text-xs text-suave">{x.ferramenta}</span>
              </span>
              <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${tudoOk ? "bg-emerald-400/15 text-emerald-300" : x.total ? "bg-rose-400/15 text-rose-300" : "bg-white/10 text-suave"}`}>
                {x.total ? `${x.passaram}/${x.total}` : "—"}
              </span>
            </button>
          );
        })}
      </div>
      {g.cards.length ? (
        <AbasCodigo key={g.id} cards={g.cards} compacto />
      ) : (
        <p className="rounded-3xl border border-white/10 p-6 text-sm text-suave">Sem resultados gravados para esta suíte.</p>
      )}
    </div>
  );
}
