"use client";
import { useMemo, useState, useTransition } from "react";
import { Minus, Plus, Trash2 } from "lucide-react";
import { definirMinimo, movimentarEstoque, solicitarReposicao } from "@/app/actions/gestao";

type Msg = { ok: boolean; texto: string } | null;
const normalizar = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export interface ProdutoSimples {
  id: string;
  nome: string;
  sku: string | null;
  estoque: number;
  minimo: number;
  /** saldo na matriz (para a filial saber o que pode pedir) */
  matriz?: number;
}

export function Busca({ produtos, onEscolher, placeholder }: { produtos: ProdutoSimples[]; onEscolher: (p: ProdutoSimples) => void; placeholder: string }) {
  const [q, setQ] = useState("");
  const achados = useMemo(() => {
    const t = normalizar(q.trim());
    if (!t) return [];
    return produtos.filter((p) => normalizar(`${p.nome} ${p.sku ?? ""}`).includes(t)).slice(0, 8);
  }, [q, produtos]);
  return (
    <div className="relative">
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder} className="campo text-sm" />
      {achados.length > 0 && (
        <ul className="vidro absolute inset-x-0 top-full z-20 mt-1 max-h-72 overflow-auto rounded-2xl bg-stone-950/90 p-1">
          {achados.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => {
                  onEscolher(p);
                  setQ("");
                }}
                className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-sm hover:bg-white/[0.07]"
              >
                <span className="truncate">
                  <span className="mr-2 font-mono text-[11px] text-suave">{p.sku}</span>
                  {p.nome}
                </span>
                <span className="shrink-0 text-xs text-suave">
                  saldo {p.estoque}
                  {p.matriz != null && ` · matriz ${p.matriz}`}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/**
 * Lançamento manual. Na filial: perda, saída avulsa e ajuste (com motivo) — entrada de mercadoria
 * só pela compra com nota. Na matriz: também a entrada do fornecedor.
 */
export function FormMovimentacao({ lojaId, produtos, permitirEntrada = false }: { lojaId: string; produtos: ProdutoSimples[]; permitirEntrada?: boolean }) {
  const [pendente, iniciar] = useTransition();
  const [msg, setMsg] = useState<Msg>(null);
  const [produto, setProduto] = useState<ProdutoSimples | null>(null);
  return (
    <form
      action={(f) =>
        iniciar(async () => {
          const r = await movimentarEstoque(f);
          setMsg(r.ok ? { ok: true, texto: r.mensagem ?? "Registrado." } : { ok: false, texto: r.erro });
          if (r.ok) setProduto(null);
        })
      }
      className="space-y-3"
    >
      <input type="hidden" name="loja_id" value={lojaId} />
      <input type="hidden" name="produto_id" value={produto?.id ?? ""} />
      {produto ? (
        <div className="vidro-leve flex items-center justify-between rounded-xl px-3 py-2.5 text-sm">
          <span className="truncate">{produto.nome}</span>
          <button type="button" onClick={() => setProduto(null)} className="text-xs text-suave hover:text-white">
            trocar
          </button>
        </div>
      ) : (
        <Busca produtos={produtos} onEscolher={setProduto} placeholder="Buscar produto por nome ou SKU…" />
      )}
      <div className="grid grid-cols-[1fr_100px] gap-3">
        <select name="tipo" className="campo text-sm" defaultValue={permitirEntrada ? "entrada" : "perda"}>
          {permitirEntrada && <option value="entrada">Entrada (compra / fornecedor)</option>}
          <option value="perda">Perda / quebra / vencido</option>
          <option value="saida">Saída avulsa</option>
          <option value="ajuste">Ajuste de inventário (±)</option>
        </select>
        <input name="quantidade" type="number" required placeholder="Qtd." className="campo text-sm" />
      </div>
      <input name="observacao" required={!permitirEntrada} minLength={3} placeholder={permitirEntrada ? "Nota fiscal, fornecedor, motivo…" : "Motivo (obrigatório) — fica visível para a matriz"} className="campo text-sm" />
      <button disabled={pendente || !produto} className="w-full rounded-full bg-marca py-2.5 text-sm font-semibold text-black disabled:opacity-40">
        {pendente ? "Registrando…" : "Registrar movimentação"}
      </button>
      {msg && <p className={`text-sm ${msg.ok ? "text-emerald-400" : "text-red-400"}`}>{msg.texto}</p>}
    </form>
  );
}

/** Monta um pedido de reposição para a matriz; já vem com os itens abaixo do mínimo */
export function MontarSolicitacao({ lojaId, produtos, sugeridos }: { lojaId: string; produtos: ProdutoSimples[]; sugeridos: { id: string; quantidade: number }[] }) {
  const porId = useMemo(() => new Map(produtos.map((p) => [p.id, p])), [produtos]);
  const [itens, setItens] = useState(sugeridos);
  const [obs, setObs] = useState("");
  const [pendente, iniciar] = useTransition();
  const [msg, setMsg] = useState<Msg>(null);

  const mudar = (id: string, q: number) => setItens((l) => l.map((i) => (i.id === id ? { ...i, quantidade: Math.max(1, q) } : i)));
  const total = itens.reduce((s, i) => s + i.quantidade, 0);

  return (
    <div className="space-y-3">
      <Busca
        produtos={produtos}
        placeholder="Adicionar produto à solicitação…"
        onEscolher={(p) => setItens((l) => (l.some((i) => i.id === p.id) ? l : [...l, { id: p.id, quantidade: Math.max(6, p.minimo * 2 - p.estoque) }]))}
      />
      {itens.length === 0 ? (
        <p className="text-sm text-suave">Nenhum item. Busque um produto acima.</p>
      ) : (
        <ul className="max-h-[420px] divide-y divide-white/[0.06] overflow-auto">
          {itens.map((i) => {
            const p = porId.get(i.id);
            if (!p) return null;
            const semSaldo = p.matriz != null && p.matriz < i.quantidade;
            return (
              <li key={i.id} className="flex items-center gap-3 py-2 text-sm">
                <div className="min-w-0 flex-1">
                  <div className="truncate">{p.nome}</div>
                  <div className={`text-xs ${semSaldo ? "text-orange-300" : "text-suave"}`}>
                    aqui {p.estoque} · mín. {p.minimo}
                    {p.matriz != null && ` · matriz ${p.matriz}`}
                  </div>
                </div>
                <div className="flex items-center rounded-full bg-white/[0.06]">
                  <button type="button" className="grid h-8 w-8 place-items-center" onClick={() => mudar(i.id, i.quantidade - 1)} aria-label="Menos">
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <input
                    value={i.quantidade}
                    onChange={(e) => mudar(i.id, Number(e.target.value.replace(/\D/g, "")) || 1)}
                    className="w-10 bg-transparent text-center text-sm font-semibold outline-none"
                    inputMode="numeric"
                  />
                  <button type="button" className="grid h-8 w-8 place-items-center" onClick={() => mudar(i.id, i.quantidade + 1)} aria-label="Mais">
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
                <button type="button" onClick={() => setItens((l) => l.filter((x) => x.id !== i.id))} className="text-suave hover:text-red-400" aria-label="Remover">
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <input value={obs} onChange={(e) => setObs(e.target.value)} placeholder="Observação para a matriz (opcional)" className="campo text-sm" />
      <button
        disabled={pendente || itens.length === 0}
        onClick={() =>
          iniciar(async () => {
            const r = await solicitarReposicao(lojaId, itens.map((i) => ({ produto_id: i.id, quantidade: i.quantidade })), obs);
            setMsg(r.ok ? { ok: true, texto: r.mensagem ?? "Enviado." } : { ok: false, texto: r.erro });
            if (r.ok) {
              setItens([]);
              setObs("");
            }
          })
        }
        className="w-full rounded-full bg-marca py-2.5 text-sm font-semibold text-black disabled:opacity-40"
      >
        {pendente ? "Enviando…" : `Enviar para a matriz · ${itens.length} produtos, ${total} un.`}
      </button>
      {msg && <p className={`text-sm ${msg.ok ? "text-emerald-400" : "text-red-400"}`}>{msg.texto}</p>}
    </div>
  );
}

/** Mínimo editável direto na tabela */
export function CampoMinimo({ lojaId, produtoId, valor }: { lojaId: string; produtoId: string; valor: number }) {
  const [v, setV] = useState(String(valor));
  const [pendente, iniciar] = useTransition();
  const salvar = () => {
    const n = Number(v);
    if (n === valor || !Number.isInteger(n)) return setV(String(valor));
    iniciar(async () => {
      const r = await definirMinimo(lojaId, produtoId, n);
      if (!r.ok) setV(String(valor));
    });
  };
  return (
    <input
      value={v}
      onChange={(e) => setV(e.target.value.replace(/\D/g, ""))}
      onBlur={salvar}
      onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
      inputMode="numeric"
      disabled={pendente}
      className="w-14 rounded-lg border border-transparent bg-transparent px-1.5 py-0.5 text-right text-suave outline-none hover:border-white/10 focus:border-marca/60 focus:text-white"
      aria-label="Estoque mínimo"
    />
  );
}
