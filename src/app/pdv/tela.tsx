"use client";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { criarPedido } from "@/app/actions/pedidos";
import { useCarrinho } from "@/lib/carrinho";
import { reais } from "@/lib/formatar";
import { precoFinal, type Categoria, type FormaPagamento, type Produto } from "@/lib/tipos";

const PAGAMENTOS: { v: FormaPagamento; rotulo: string }[] = [
  { v: "pix", rotulo: "PIX" },
  { v: "debito", rotulo: "Débito" },
  { v: "credito", rotulo: "Crédito" },
  { v: "dinheiro", rotulo: "Dinheiro" },
];

const normalizar = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export function TelaPdv({
  totem,
  operador,
  adega,
  lojaSlug,
  produtos,
  categorias,
}: {
  totem: boolean;
  operador: string | null;
  adega: string;
  lojaSlug: string;
  produtos: Produto[];
  categorias: Categoria[];
}) {
  const { itens, adicionar, alterar, subtotal, limpar } = useCarrinho();
  const router = useRouter();
  const [cat, setCat] = useState<string | null>(null);
  const [busca, setBusca] = useState("");
  const [pagamento, setPagamento] = useState<FormaPagamento>("pix");
  const [pendente, iniciar] = useTransition();
  const [aviso, setAviso] = useState<{ ok: boolean; texto: string } | null>(null);

  const lista = useMemo(() => {
    const q = normalizar(busca.trim());
    return produtos.filter((p) => (!cat || p.categoria_id === cat) && (!q || normalizar(`${p.nome} ${p.marca ?? ""} ${p.sku ?? ""} ${p.ean ?? ""}`).includes(q)));
  }, [produtos, cat, busca]);

  const qtdNoCarrinho = (id: string) => itens.filter((i) => i.produto_id === id).reduce((s, i) => s + i.quantidade, 0);

  function finalizar() {
    setAviso(null);
    iniciar(async () => {
      const r = await criarPedido({
        canal: totem ? "totem" : "pdv",
        loja_slug: lojaSlug,
        itens: itens.map((i) => ({ produto_id: i.produto_id, quantidade: i.quantidade, gelada: i.gelada })),
        forma_pagamento: pagamento,
        tipo_entrega: "retirada",
      });
      if (!r.ok) return setAviso({ ok: false, texto: r.erro });
      limpar();
      setAviso({
        ok: true,
        texto: totem
          ? `Pedido #${r.numero} enviado! Pague ${reais(r.total)} no caixa e retire suas bebidas.`
          : `Venda #${r.numero} registrada — ${reais(r.total)}${r.demo ? " (demo)" : ""}`,
      });
      router.refresh(); // atualiza saldo de estoque na grade
    });
  }

  const grande = totem ? "text-base" : "text-sm";

  return (
    <div className="flex h-dvh flex-col lg:flex-row">
      <section className="flex min-h-0 min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-3 border-b border-borda p-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icons/logo-24h.svg" alt="" className="h-9 w-9 rounded-lg" />
          <div className="leading-tight">
            <div className="font-bold">{totem ? "Autoatendimento" : "Caixa"}</div>
            <div className="text-xs text-suave">{operador ? `${adega} · ${operador}` : adega}</div>
          </div>
          <input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar nome, SKU ou código de barras…"
            className="ml-auto w-full max-w-xs rounded-full border border-borda bg-superficie px-4 py-2.5 outline-none focus:border-marca"
          />
        </header>
        <nav className="scroll-x flex gap-2 overflow-x-auto border-b border-borda p-2">
          <button onClick={() => setCat(null)} className={`whitespace-nowrap rounded-full px-4 py-2 ${grande} ${!cat ? "bg-marca text-fundo" : "bg-superficie"}`}>
            Tudo
          </button>
          {categorias.map((c) => (
            <button
              key={c.id}
              onClick={() => setCat(c.id)}
              className={`whitespace-nowrap rounded-full px-4 py-2 ${grande} ${cat === c.id ? "bg-marca text-fundo" : "bg-superficie"}`}
            >
              {c.icone} {c.nome}
            </button>
          ))}
        </nav>
        <div className="grid flex-1 auto-rows-min grid-cols-2 gap-2 overflow-y-auto p-2 sm:grid-cols-3 xl:grid-cols-4">
          {lista.map((p) => {
            const disponivel = p.estoque - qtdNoCarrinho(p.id);
            return (
              <button
                key={p.id}
                disabled={disponivel <= 0}
                onClick={() => adicionar({ produto_id: p.id, nome: p.nome, preco: precoFinal(p), gelada: p.vende_gelada })}
                className={`flex min-h-24 flex-col justify-between rounded-xl border border-borda bg-superficie p-3 text-left transition active:scale-[0.97] disabled:opacity-40 ${grande}`}
              >
                <span className="line-clamp-2">{p.nome}</span>
                <span className="mt-2 flex items-end justify-between">
                  <span className="font-bold text-marca">{reais(precoFinal(p))}</span>
                  <span className="text-xs text-suave">{disponivel > 0 ? `${disponivel} un.` : "esgotado"}</span>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <aside className="flex max-h-[45dvh] flex-col border-t border-borda bg-superficie lg:max-h-none lg:w-96 lg:shrink-0 lg:border-l lg:border-t-0">
        <ul className="flex-1 divide-y divide-borda overflow-y-auto">
          {itens.length === 0 && <li className="p-6 text-center text-sm text-suave">{totem ? "Toque nos produtos para montar seu pedido" : "Nenhum item"}</li>}
          {itens.map((i) => (
            <li key={i.produto_id + i.gelada} className="flex items-center gap-2 px-3 py-2 text-sm">
              <span className="min-w-0 flex-1 truncate">{i.nome}</span>
              <button className="h-8 w-8 rounded-full border border-borda" onClick={() => alterar(i.produto_id, i.gelada, i.quantidade - 1)}>
                −
              </button>
              <span className="w-6 text-center font-bold">{i.quantidade}</span>
              <button className="h-8 w-8 rounded-full border border-borda" onClick={() => alterar(i.produto_id, i.gelada, i.quantidade + 1)}>
                +
              </button>
              <span className="w-20 text-right">{reais(i.preco * i.quantidade)}</span>
            </li>
          ))}
        </ul>
        <div className="safe-bottom space-y-3 border-t border-borda p-3">
          <div className="grid grid-cols-4 gap-1.5">
            {PAGAMENTOS.map((p) => (
              <button
                key={p.v}
                onClick={() => setPagamento(p.v)}
                className={`rounded-lg border py-2 text-xs font-semibold ${pagamento === p.v ? "border-marca bg-marca/10 text-marca" : "border-borda"}`}
              >
                {p.rotulo}
              </button>
            ))}
          </div>
          {aviso && <p className={`rounded-lg p-2 text-sm ${aviso.ok ? "bg-emerald-500/10 text-emerald-400" : "bg-red-500/10 text-red-400"}`}>{aviso.texto}</p>}
          <button
            onClick={finalizar}
            disabled={pendente || itens.length === 0}
            className="flex w-full items-center justify-between rounded-full bg-marca px-5 py-4 text-lg font-black text-fundo disabled:opacity-40"
          >
            <span>{pendente ? "Enviando…" : totem ? "Enviar pedido" : "Finalizar venda"}</span>
            <span>{reais(subtotal)}</span>
          </button>
        </div>
      </aside>
    </div>
  );
}
