"use client";
import { useState, useTransition } from "react";
import { movimentarEstoque } from "@/app/actions/gestao";

const campo = "rounded-xl border border-borda bg-fundo px-3 py-2.5 text-sm outline-none focus:border-marca";

export function FormMovimentacao({ produtos }: { produtos: { id: string; nome: string }[] }) {
  const [pendente, iniciar] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; texto: string } | null>(null);

  return (
    <form
      action={(f) =>
        iniciar(async () => {
          const r = await movimentarEstoque(f);
          setMsg(r.ok ? { ok: true, texto: "Movimentação registrada." } : { ok: false, texto: r.erro });
        })
      }
      className="grid gap-3 rounded-2xl border border-borda bg-superficie p-4 sm:grid-cols-[2fr_1fr_110px_2fr_auto]"
    >
      <select name="produto_id" required className={campo} defaultValue="">
        <option value="" disabled>
          Produto…
        </option>
        {produtos.map((p) => (
          <option key={p.id} value={p.id}>
            {p.nome}
          </option>
        ))}
      </select>
      <select name="tipo" className={campo} defaultValue="entrada">
        <option value="entrada">Entrada (fornecedor)</option>
        <option value="perda">Perda / quebra</option>
        <option value="saida">Saída avulsa</option>
        <option value="ajuste">Ajuste (±)</option>
      </select>
      <input name="quantidade" type="number" required placeholder="Qtd." className={campo} />
      <input name="observacao" placeholder="Nota fiscal, motivo…" className={campo} />
      <button disabled={pendente} className="rounded-full bg-marca px-5 py-2.5 text-sm font-bold text-fundo disabled:opacity-50">
        {pendente ? "…" : "Registrar"}
      </button>
      {msg && <p className={`text-sm sm:col-span-5 ${msg.ok ? "text-emerald-400" : "text-red-400"}`}>{msg.texto}</p>}
    </form>
  );
}
