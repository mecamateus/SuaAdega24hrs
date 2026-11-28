"use client";
import { useState, useTransition } from "react";
import { enviarReposicao, receberReposicao, recusarReposicao } from "@/app/actions/gestao";
import type { Solicitacao } from "@/lib/tipos";

type R = { ok: boolean; erro?: string; mensagem?: string };

function useAcao() {
  const [pendente, iniciar] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; texto: string } | null>(null);
  const rodar = (fn: () => Promise<R>) =>
    iniciar(async () => {
      const r = await fn();
      setMsg(r.ok ? (r.mensagem ? { ok: true, texto: r.mensagem } : null) : { ok: false, texto: r.erro ?? "Erro" });
    });
  return { pendente, msg, rodar };
}

const Aviso = ({ msg }: { msg: { ok: boolean; texto: string } | null }) =>
  msg ? <p className={`text-xs ${msg.ok ? "text-emerald-400" : "text-red-400"}`}>{msg.texto}</p> : null;

/** Ações da filial: confirmar recebimento ou cancelar enquanto a matriz não respondeu */
export function AcoesFilial({ s }: { s: Pick<Solicitacao, "id" | "status"> }) {
  const { pendente, msg, rodar } = useAcao();
  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex gap-2">
        {s.status === "pendente" && (
          <button disabled={pendente} onClick={() => confirm("Cancelar esta solicitação?") && rodar(() => recusarReposicao(s.id, "Cancelada pela filial"))} className="rounded-full border border-white/10 px-3 py-1.5 text-xs text-white/70 hover:text-white">
            Cancelar
          </button>
        )}
        {s.status === "enviada" && (
          <button disabled={pendente} onClick={() => rodar(() => receberReposicao(s.id))} className="rounded-full bg-emerald-400 px-4 py-1.5 text-xs font-semibold text-black disabled:opacity-50">
            {pendente ? "…" : "Confirmar recebimento"}
          </button>
        )}
      </div>
      <Aviso msg={msg} />
    </div>
  );
}

/** Matriz: confere o saldo, ajusta quantidades e envia (ou recusa) */
export function AtenderSolicitacao({ s, saldoMatriz }: { s: Solicitacao; saldoMatriz: Record<string, number> }) {
  const [qtd, setQtd] = useState<Record<string, number>>(() => Object.fromEntries(s.itens.map((i) => [i.produto_id, Math.min(i.quantidade, saldoMatriz[i.produto_id] ?? 0)])));
  const [resposta, setResposta] = useState("");
  const { pendente, msg, rodar } = useAcao();
  const parcial = s.itens.some((i) => (qtd[i.produto_id] ?? 0) < i.quantidade);

  return (
    <div className="space-y-3">
      <table className="w-full text-sm">
        <thead className="text-left text-xs text-suave">
          <tr>
            <th className="py-1 font-medium">Produto</th>
            <th className="py-1 text-right font-medium">Pedido</th>
            <th className="py-1 text-right font-medium">Na matriz</th>
            <th className="py-1 text-right font-medium">Enviar</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/[0.05]">
          {s.itens.map((i) => {
            const saldo = saldoMatriz[i.produto_id] ?? 0;
            return (
              <tr key={i.produto_id}>
                <td className="py-1.5 pr-2">
                  <span className="mr-1.5 font-mono text-[11px] text-suave">{i.sku}</span>
                  {i.nome}
                </td>
                <td className="py-1.5 text-right">{i.quantidade}</td>
                <td className={`py-1.5 text-right ${saldo < i.quantidade ? "text-orange-300" : "text-suave"}`}>{saldo}</td>
                <td className="py-1.5 text-right">
                  <input
                    value={qtd[i.produto_id] ?? 0}
                    onChange={(e) => setQtd((q) => ({ ...q, [i.produto_id]: Math.min(saldo, Number(e.target.value.replace(/\D/g, "")) || 0) }))}
                    inputMode="numeric"
                    className="w-16 rounded-lg border border-white/10 bg-white/[0.04] px-2 py-1 text-right outline-none focus:border-marca/60"
                  />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <input value={resposta} onChange={(e) => setResposta(e.target.value)} placeholder="Recado para a filial (opcional)" className="campo text-sm" />
      <div className="flex flex-wrap items-center justify-end gap-2">
        <Aviso msg={msg} />
        <button
          disabled={pendente}
          onClick={() => {
            const motivo = prompt("Motivo da recusa:", resposta || "Sem saldo na matriz");
            if (motivo !== null) rodar(() => recusarReposicao(s.id, motivo));
          }}
          className="rounded-full border border-white/10 px-4 py-2 text-xs text-white/70 hover:text-white"
        >
          Recusar
        </button>
        <button disabled={pendente} onClick={() => rodar(() => enviarReposicao(s.id, qtd, resposta))} className="rounded-full bg-marca px-5 py-2 text-xs font-semibold text-black disabled:opacity-50">
          {pendente ? "Enviando…" : parcial ? "Enviar parcial" : "Aprovar e enviar"}
        </button>
      </div>
    </div>
  );
}
