"use client";
import { useState, useTransition } from "react";
import { UserPlus } from "lucide-react";
import { atualizarFuncionario, convidarFuncionario } from "@/app/actions/equipe";
import { DESCRICAO_PAPEL, ROTULO_PAPEL, type Loja, type Membro, type PapelEquipe } from "@/lib/tipos";

type Msg = { ok: boolean; texto: string } | null;

export function FormConvite({ papeis, lojas, lojaFixa }: { papeis: PapelEquipe[]; lojas: Loja[]; lojaFixa?: Loja }) {
  const inicial: PapelEquipe = papeis.includes("vendedor") ? "vendedor" : papeis[0];
  const [papel, setPapel] = useState<PapelEquipe>(inicial);
  const [pendente, iniciar] = useTransition();
  const [msg, setMsg] = useState<Msg>(null);
  const filiais = lojas.filter((l) => l.tipo === "filial" && l.ativo);
  return (
    <form
      action={(f) =>
        iniciar(async () => {
          const r = await convidarFuncionario(f);
          setMsg(r.ok ? { ok: true, texto: r.mensagem } : { ok: false, texto: r.erro });
          if (r.ok) setPapel(inicial);
        })
      }
      className="space-y-3"
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <input name="nome" required placeholder="Nome" className="campo text-sm" />
        <input name="email" type="email" required placeholder="E-mail" className="campo text-sm" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <select name="papel" value={papel} onChange={(e) => setPapel(e.target.value as PapelEquipe)} className="campo text-sm">
          {papeis.map((p) => (
            <option key={p} value={p}>
              {ROTULO_PAPEL[p]}
            </option>
          ))}
        </select>
        {lojaFixa ? (
          <input type="hidden" name="loja_id" value={lojaFixa.id} />
        ) : (
          <select name="loja_id" disabled={papel === "admin_matriz"} className="campo text-sm disabled:opacity-40">
            {papel === "admin_matriz" ? <option>Empresa toda</option> : filiais.map((l) => <option key={l.id} value={l.id}>{l.nome}</option>)}
          </select>
        )}
      </div>
      <p className="text-xs text-suave">{DESCRICAO_PAPEL[papel]}</p>
      <button disabled={pendente} className="flex w-full items-center justify-center gap-2 rounded-full bg-marca py-2.5 text-sm font-semibold text-black disabled:opacity-50">
        <UserPlus className="h-4 w-4" /> {pendente ? "Enviando…" : "Enviar convite por e-mail"}
      </button>
      {msg && <p className={`text-sm ${msg.ok ? "text-emerald-400" : "text-red-400"}`}>{msg.texto}</p>}
    </form>
  );
}

export function AcoesMembro({ m, papeis, lojas, podeMudarFilial, editavel }: { m: Membro; papeis: PapelEquipe[]; lojas: Loja[]; podeMudarFilial: boolean; editavel: boolean }) {
  const [pendente, iniciar] = useTransition();
  const [erro, setErro] = useState<string | null>(null);
  const rodar = (d: Parameters<typeof atualizarFuncionario>[1]) =>
    iniciar(async () => {
      const r = await atualizarFuncionario(m.user_id, d);
      setErro(r.ok ? null : r.erro);
    });
  if (!editavel) return <span className="text-xs text-suave">—</span>;
  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      <select disabled={pendente} value={m.papel} onChange={(e) => rodar({ papel: e.target.value as PapelEquipe })} className="rounded-lg border border-white/10 bg-white/[0.04] px-2 py-1 text-xs">
        {[...new Set([m.papel, ...papeis])].map((p) => (
          <option key={p} value={p}>
            {ROTULO_PAPEL[p]}
          </option>
        ))}
      </select>
      {podeMudarFilial && m.papel !== "admin_matriz" && (
        <select disabled={pendente} value={m.loja_id ?? ""} onChange={(e) => rodar({ loja_id: e.target.value })} className="rounded-lg border border-white/10 bg-white/[0.04] px-2 py-1 text-xs">
          {lojas
            .filter((l) => l.tipo === "filial")
            .map((l) => (
              <option key={l.id} value={l.id}>
                {l.nome.replace("Filial ", "")}
              </option>
            ))}
        </select>
      )}
      <button
        disabled={pendente}
        onClick={() => (m.ativo ? confirm(`Bloquear o acesso de ${m.nome}?`) : true) && rodar({ ativo: !m.ativo })}
        className={`rounded-full px-3 py-1 text-xs ${m.ativo ? "border border-white/10 text-white/70 hover:text-white" : "bg-emerald-400 font-semibold text-black"}`}
      >
        {m.ativo ? "Bloquear" : "Reativar"}
      </button>
      {erro && <span className="w-full text-right text-xs text-red-400">{erro}</span>}
    </div>
  );
}
