"use client";
import { useState, type ReactNode } from "react";

export type CardCodigo = {
  id: string;
  icone: ReactNode;
  titulo: string;
  texto: string;
  status?: ReactNode;
  partes: { arquivo: string; linha: number; html: ReactNode; nota?: string }[];
};

/** Cards à esquerda; ao clicar, o painel de código à direita mostra o trecho real daquele card. */
export function AbasCodigo({ cards, rodape, compacto = false }: { cards: CardCodigo[]; rodape?: ReactNode; compacto?: boolean }) {
  const [ativo, setAtivo] = useState(cards[0]?.id);
  const card = cards.find((c) => c.id === ativo) ?? cards[0];
  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_1.15fr]">
      <div className={`grid content-start ${compacto ? "max-h-[640px] gap-2 overflow-auto pr-1" : "gap-3 sm:grid-cols-2"}`}>
        {cards.map((c) => {
          const sel = c.id === card.id;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => setAtivo(c.id)}
              aria-pressed={sel}
              className={`${compacto ? "rounded-2xl px-4 py-3" : "rounded-3xl p-5"} border text-left transition ${
                sel ? "border-marca/50 bg-marca/10 shadow-lg shadow-marca/10" : "border-white/10 bg-white/[0.03] hover:bg-white/[0.06]"
              }`}
            >
              {compacto ? (
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 shrink-0">{c.icone}</span>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-medium leading-snug">{c.titulo}</h3>
                    <p className="mt-0.5 text-xs text-suave">{c.texto}</p>
                  </div>
                  {c.status}
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <span className={sel ? "text-marca" : "text-white/70"}>{c.icone}</span>
                    {c.status}
                  </div>
                  <h3 className="mt-3 font-semibold">{c.titulo}</h3>
                  <p className="mt-1.5 text-sm text-suave">{c.texto}</p>
                </>
              )}
            </button>
          );
        })}
      </div>

      <div className="flex min-w-0 flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#0d0b0a] shadow-2xl shadow-black/50 lg:sticky lg:top-6 lg:max-h-[calc(100dvh-3rem)]">
        <div className="flex items-center gap-1.5 border-b border-white/10 px-4 py-3">
          <span className="h-3 w-3 rounded-full bg-red-500/70" />
          <span className="h-3 w-3 rounded-full bg-yellow-500/70" />
          <span className="h-3 w-3 rounded-full bg-green-500/70" />
          <span className="ml-3 truncate text-sm font-medium text-white/80">{card.titulo}</span>
        </div>
        <div key={card.id} className="anim-surgir min-h-0 flex-1 space-y-4 overflow-auto p-4">
          {card.partes.map((p, i) => (
            <div key={i}>
              <div className="mb-1.5 flex items-baseline justify-between gap-3 font-mono text-[11px] text-suave">
                <span className="truncate">{p.arquivo}</span>
                {p.linha > 0 && <span className="shrink-0">linha {p.linha}</span>}
              </div>
              {p.nota && <p className="mb-2 text-xs text-white/60">{p.nota}</p>}
              <pre className="overflow-x-auto rounded-xl bg-white/[0.03] p-3 font-mono text-[12px] leading-relaxed text-white/85">{p.html}</pre>
            </div>
          ))}
        </div>
        {rodape}
      </div>
    </div>
  );
}
