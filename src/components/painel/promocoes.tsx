"use client";
import { useMemo, useState, useTransition } from "react";
import { BadgePercent, X } from "lucide-react";
import { criarPromocao, encerrarPromocao } from "@/app/actions/gestao";
import { reais } from "@/lib/formatar";
import { Busca, type ProdutoSimples } from "./estoque";

type ProdutoPromo = ProdutoSimples & { preco: number };

/** Cadastro de promoção: preço, lote de unidades e prazo opcional */
export function FormPromocao({ produtos, escopos }: { produtos: ProdutoPromo[]; escopos: { valor: string; rotulo: string }[] }) {
  const [produto, setProduto] = useState<ProdutoPromo | null>(null);
  const [preco, setPreco] = useState("");
  const [pendente, iniciar] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; texto: string } | null>(null);
  const porId = useMemo(() => new Map(produtos.map((p) => [p.id, p])), [produtos]);
  const valor = Number(preco.replace(",", "."));
  const desconto = produto && valor > 0 && valor < produto.preco ? Math.round((1 - valor / produto.preco) * 100) : null;
  const [amanha] = useState(() => new Date(Date.now() + 86400000).toLocaleDateString("en-CA"));

  return (
    <form
      action={(f) =>
        iniciar(async () => {
          const r = await criarPromocao(f);
          setMsg(r.ok ? { ok: true, texto: r.mensagem ?? "Promoção criada." } : { ok: false, texto: r.erro });
          if (r.ok) {
            setProduto(null);
            setPreco("");
          }
        })
      }
      className="space-y-3"
    >
      <input type="hidden" name="produto_id" value={produto?.id ?? ""} />
      {produto ? (
        <div className="vidro-leve flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-sm">
          <span className="min-w-0">
            <span className="block truncate">{produto.nome}</span>
            <span className="text-xs text-suave">
              preço normal {reais(produto.preco)} · estoque {produto.estoque}
            </span>
          </span>
          <button type="button" onClick={() => setProduto(null)} className="text-xs text-suave hover:text-white">
            trocar
          </button>
        </div>
      ) : (
        <Busca produtos={produtos} onEscolher={(p) => setProduto(porId.get(p.id) ?? null)} placeholder="Produto em promoção (nome ou SKU)…" />
      )}
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="space-y-1 text-xs text-suave">
          Preço promocional (R$)
          <input name="preco" value={preco} onChange={(e) => setPreco(e.target.value)} required inputMode="decimal" placeholder="0,00" className="campo text-sm" />
        </label>
        <label className="space-y-1 text-xs text-suave">
          Unidades na promoção
          <input name="quantidade" required inputMode="numeric" placeholder="ex.: 60" className="campo text-sm" />
        </label>
        <label className="space-y-1 text-xs text-suave">
          Termina em (opcional)
          <input name="fim" type="date" min={amanha} className="campo text-sm" />
        </label>
      </div>
      <label className="block space-y-1 text-xs text-suave">
        Onde vale
        <select name="loja_id" className="campo text-sm" defaultValue={escopos[0]?.valor}>
          {escopos.map((e) => (
            <option key={e.valor} value={e.valor}>
              {e.rotulo}
            </option>
          ))}
        </select>
      </label>
      <p className="text-xs text-suave">
        {desconto != null ? <span className="font-semibold text-marca">{desconto}% de desconto. </span> : null}
        Quando vender todas as unidades ou chegar a data de fim, o produto volta sozinho ao preço normal.
      </p>
      <button disabled={pendente || !produto} className="flex w-full items-center justify-center gap-2 rounded-full bg-marca py-2.5 text-sm font-semibold text-black disabled:opacity-40">
        <BadgePercent className="h-4 w-4" /> {pendente ? "Criando…" : "Criar promoção"}
      </button>
      {msg && <p className={`text-sm ${msg.ok ? "text-emerald-400" : "text-red-400"}`}>{msg.texto}</p>}
    </form>
  );
}

export function EncerrarPromocao({ id, nome }: { id: string; nome: string }) {
  const [pendente, iniciar] = useTransition();
  return (
    <button
      disabled={pendente}
      onClick={() => confirm(`Encerrar a promoção de "${nome}"? O produto volta ao preço normal.`) && iniciar(async () => void (await encerrarPromocao(id)))}
      className="inline-flex items-center gap-1 rounded-full border border-white/10 px-2.5 py-1 text-xs text-white/70 hover:text-white disabled:opacity-50"
    >
      <X className="h-3 w-3" /> {pendente ? "…" : "Encerrar"}
    </button>
  );
}
