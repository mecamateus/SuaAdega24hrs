"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { criarPedido } from "@/app/actions/pedidos";
import { useCarrinho } from "@/lib/carrinho";
import { reais } from "@/lib/formatar";
import type { FormaPagamento } from "@/lib/tipos";

const PAGAMENTOS: { v: FormaPagamento; rotulo: string }[] = [
  { v: "pix", rotulo: "PIX" },
  { v: "credito", rotulo: "Crédito" },
  { v: "debito", rotulo: "Débito" },
  { v: "dinheiro", rotulo: "Dinheiro" },
];

const campo = "w-full rounded-xl border border-borda bg-fundo px-3 py-3 text-base outline-none focus:border-marca";

export function Checkout({ taxaEntrega, pedidoMinimo }: { taxaEntrega: number; pedidoMinimo: number }) {
  const { itens, alterar, subtotal, limpar } = useCarrinho();
  const router = useRouter();
  const [pendente, iniciar] = useTransition();
  const [erro, setErro] = useState<string | null>(null);
  const [tipo, setTipo] = useState<"entrega" | "retirada">("entrega");
  const [pagamento, setPagamento] = useState<FormaPagamento>("pix");

  const taxa = tipo === "entrega" ? taxaEntrega : 0;
  const total = subtotal + taxa;
  const faltaMinimo = Math.max(0, pedidoMinimo - subtotal);

  if (itens.length === 0) {
    return (
      <div className="py-20 text-center">
        <div className="text-5xl">🛒</div>
        <p className="mt-3 text-suave">Seu carrinho está vazio.</p>
        <Link href="/" className="mt-6 inline-block rounded-full bg-marca px-6 py-3 font-bold text-fundo">
          Ver bebidas
        </Link>
      </div>
    );
  }

  function enviar(form: FormData) {
    setErro(null);
    const f = (k: string) => String(form.get(k) ?? "").trim();
    iniciar(async () => {
      const r = await criarPedido({
        canal: window.matchMedia("(display-mode: standalone)").matches ? "app" : "site",
        itens: itens.map((i) => ({ produto_id: i.produto_id, quantidade: i.quantidade, gelada: i.gelada })),
        forma_pagamento: pagamento,
        tipo_entrega: tipo,
        cliente: { nome: f("nome"), telefone: f("telefone") },
        endereco:
          tipo === "entrega"
            ? { logradouro: f("logradouro"), numero: f("numero"), complemento: f("complemento"), bairro: f("bairro"), referencia: f("referencia") }
            : undefined,
        troco_para: pagamento === "dinheiro" && f("troco") ? Number(f("troco").replace(",", ".")) : null,
        observacao: f("observacao"),
      });
      if (!r.ok) return setErro(r.erro);
      limpar();
      router.push(`/pedido/${r.id}?n=${r.numero}&t=${r.total}${r.demo ? "&demo=1" : ""}`);
    });
  }

  return (
    <form action={enviar} className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-[1fr_380px]">
      <div className="space-y-6">
        <section>
          <h1 className="mb-3 text-xl font-bold">Seu pedido</h1>
          <ul className="divide-y divide-borda rounded-2xl border border-borda bg-superficie">
            {itens.map((i) => (
              <li key={i.produto_id + i.gelada} className="flex items-center gap-3 p-3">
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm">{i.nome}</div>
                  <div className="text-xs text-suave">
                    {reais(i.preco)} {i.gelada && <span className="text-gelado">· ❄ gelada</span>}
                  </div>
                </div>
                <div className="flex items-center rounded-full border border-borda">
                  <button type="button" className="h-9 w-9" onClick={() => alterar(i.produto_id, i.gelada, i.quantidade - 1)} aria-label="Menos">
                    −
                  </button>
                  <span className="w-6 text-center text-sm font-bold">{i.quantidade}</span>
                  <button type="button" className="h-9 w-9" onClick={() => alterar(i.produto_id, i.gelada, i.quantidade + 1)} aria-label="Mais">
                    +
                  </button>
                </div>
                <div className="w-20 text-right text-sm font-semibold">{reais(i.preco * i.quantidade)}</div>
              </li>
            ))}
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="font-bold">Como você quer receber?</h2>
          <div className="grid grid-cols-2 gap-2">
            {(["entrega", "retirada"] as const).map((t) => (
              <button
                type="button"
                key={t}
                onClick={() => setTipo(t)}
                className={`rounded-xl border py-3 text-sm font-semibold ${tipo === t ? "border-marca bg-marca/10 text-marca" : "border-borda"}`}
              >
                {t === "entrega" ? `🛵 Entrega (${reais(taxaEntrega)})` : "🏪 Retirar na loja"}
              </button>
            ))}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <input name="nome" required placeholder="Seu nome" autoComplete="name" className={campo} />
            <input name="telefone" required placeholder="WhatsApp com DDD" inputMode="tel" autoComplete="tel" className={campo} />
          </div>
          {tipo === "entrega" && (
            <div className="grid grid-cols-[1fr_96px] gap-3">
              <input name="logradouro" required placeholder="Rua / avenida" autoComplete="address-line1" className={campo} />
              <input name="numero" required placeholder="Nº" className={campo} />
              <input name="bairro" required placeholder="Bairro" className={`${campo} col-span-2`} />
              <input name="complemento" placeholder="Apto, bloco (opcional)" className={`${campo} col-span-2`} />
              <input name="referencia" placeholder="Ponto de referência (opcional)" className={`${campo} col-span-2`} />
            </div>
          )}
        </section>

        <section className="space-y-3">
          <h2 className="font-bold">Pagamento {tipo === "entrega" ? "na entrega" : "na retirada"}</h2>
          <div className="grid grid-cols-4 gap-2">
            {PAGAMENTOS.map((p) => (
              <button
                type="button"
                key={p.v}
                onClick={() => setPagamento(p.v)}
                className={`rounded-xl border py-3 text-sm font-semibold ${pagamento === p.v ? "border-marca bg-marca/10 text-marca" : "border-borda"}`}
              >
                {p.rotulo}
              </button>
            ))}
          </div>
          {pagamento === "dinheiro" && <input name="troco" inputMode="decimal" placeholder="Troco para quanto? (opcional)" className={campo} />}
          <textarea name="observacao" rows={2} maxLength={500} placeholder="Observações (opcional)" className={campo} />
        </section>
      </div>

      <aside className="h-fit space-y-2 rounded-2xl border border-borda bg-superficie p-4 lg:sticky lg:top-20">
        <div className="flex justify-between text-sm">
          <span className="text-suave">Subtotal</span>
          <span>{reais(subtotal)}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-suave">Entrega</span>
          <span>{taxa ? reais(taxa) : "—"}</span>
        </div>
        <div className="flex justify-between border-t border-borda pt-2 text-lg font-black">
          <span>Total</span>
          <span className="text-marca">{reais(total)}</span>
        </div>
        {faltaMinimo > 0 && <p className="text-xs text-orange-400">Faltam {reais(faltaMinimo)} para o pedido mínimo.</p>}
        {erro && <p className="rounded-lg bg-red-500/10 p-2 text-sm text-red-400">{erro}</p>}
        <button
          disabled={pendente || faltaMinimo > 0}
          className="mt-2 w-full rounded-full bg-marca py-4 font-bold text-fundo disabled:opacity-50"
        >
          {pendente ? "Enviando…" : "Fazer pedido"}
        </button>
        <p className="text-center text-[11px] text-suave">Ao pedir, você confirma ter 18 anos ou mais.</p>
      </aside>
    </form>
  );
}
