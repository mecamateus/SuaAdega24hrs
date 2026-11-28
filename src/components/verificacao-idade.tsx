"use client";
import { useEffect, useState } from "react";

const CHAVE = "sa24:maior18";

/** Confirmação de maioridade exigida para venda de bebida alcoólica (ECA, art. 243 / Lei 13.106/2015). */
export function VerificacaoIdade() {
  const [aberto, setAberto] = useState(false);
  const [recusou, setRecusou] = useState(false);

  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- leitura única do localStorage
      if (localStorage.getItem(CHAVE) !== "sim") setAberto(true);
    } catch {
      setAberto(true);
    }
  }, []);

  if (!aberto) return null;

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/85 p-6 backdrop-blur-sm" role="dialog" aria-modal="true">
      <div className="w-full max-w-sm rounded-3xl border border-borda bg-superficie p-6 text-center">
        <div className="text-4xl">🔞</div>
        {recusou ? (
          <>
            <h2 className="mt-3 text-xl font-bold">Volte quando tiver 18 anos</h2>
            <p className="mt-2 text-sm text-suave">A venda de bebidas alcoólicas para menores de 18 anos é proibida por lei.</p>
          </>
        ) : (
          <>
            <h2 className="mt-3 text-xl font-bold">Você tem 18 anos ou mais?</h2>
            <p className="mt-2 text-sm text-suave">
              Este site vende bebidas alcoólicas. Na entrega, o documento com foto pode ser solicitado.
            </p>
            <div className="mt-6 grid grid-cols-2 gap-3">
              <button onClick={() => setRecusou(true)} className="rounded-full border border-borda py-3 font-semibold">
                Não
              </button>
              <button
                onClick={() => {
                  try {
                    localStorage.setItem(CHAVE, "sim");
                  } catch {}
                  setAberto(false);
                }}
                className="rounded-full bg-marca py-3 font-bold text-fundo"
              >
                Sim, tenho
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
