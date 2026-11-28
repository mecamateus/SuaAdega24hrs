"use client";
import Link from "next/link";
import { Bike, Store } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { criarPedido } from "@/app/actions/pedidos";
import { useCarrinho } from "@/lib/carrinho";
import { reais } from "@/lib/formatar";
import type { FormaPagamento } from "@/lib/tipos";

const PAGAMENTOS: { v: FormaPagamento; rotulo: string; detalhe: string }[] = [
  { v: "pix", rotulo: "Pix", detalhe: "aprovação na hora" },
  { v: "credito", rotulo: "Cartão de crédito", detalhe: "Visa, Master, Elo" },
  { v: "nupay", rotulo: "NuPay", detalhe: "pague pelo app Nubank" },
];

const campo = "campo";

export function Checkout({ taxaEntrega, pedidoMinimo, loja }: { taxaEntrega: number; pedidoMinimo: number; loja: string }) {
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
        <Link href="/" className="mt-6 inline-block rounded-2xl bg-marca px-6 py-3 font-semibold text-black">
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
        observacao: f("observacao"),
      });
      if (!r.ok) return setErro(r.erro);
      limpar();
      router.push(`/pedido/${r.id}`);
    });
  }

  return (
    <form action={enviar} className="mx-auto grid max-w-5xl gap-6 pt-4 lg:grid-cols-[1fr_360px]">
      <div className="space-y-6">
        <section>
          <h1 className="font-display text-3xl font-semibold tracking-tight">Finalizar pedido</h1>
          <p className="mb-4 mt-1 text-sm text-suave">Comprando na {loja}</p>
          <ul className="vidro divide-y divide-white/[0.06] rounded-3xl px-1">
            {itens.map((i) => (
              <li key={i.produto_id + i.gelada} className="flex items-center gap-3 p-3">
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm">{i.nome}</div>
                  <div className="text-xs text-suave">
                    {reais(i.preco)} {i.gelada && <span className="text-gelado">· ❄ gelada</span>}
                  </div>
                </div>
                <div className="flex items-center rounded-full bg-white/[0.06]">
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
          <h2 className="font-display text-lg font-semibold">Como você quer receber?</h2>
          <div className="grid grid-cols-2 gap-2">
            {(["entrega", "retirada"] as const).map((t) => (
              <button
                type="button"
                key={t}
                onClick={() => setTipo(t)}
                className={`rounded-2xl border py-3 text-sm font-medium transition ${tipo === t ? "border-marca/60 bg-marca/10 text-marca" : "border-white/10 bg-white/[0.03] text-white/70 hover:text-white"}`}
              >
                <span className="flex items-center justify-center gap-2">{t === "entrega" ? <><Bike className="h-4 w-4" /> Entrega · {reais(taxaEntrega)}</> : <><Store className="h-4 w-4" /> Retirar na loja</>}</span>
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
          <h2 className="font-display text-lg font-semibold">Pagamento online</h2>
          <div className="grid gap-2 sm:grid-cols-3">
            {PAGAMENTOS.map((p) => (
              <button
                type="button"
                key={p.v}
                onClick={() => setPagamento(p.v)}
                className={`rounded-2xl border px-3 py-3 text-left transition ${pagamento === p.v ? "border-marca/60 bg-marca/10" : "border-white/10 bg-white/[0.03] hover:bg-white/[0.06]"}`}
              >
                <span className={`block text-sm font-semibold ${pagamento === p.v ? "text-marca" : ""}`}>{p.rotulo}</span>
                <span className="block text-xs text-suave">{p.detalhe}</span>
              </button>
            ))}
          </div>
          <p className="text-xs text-suave">Assim que o pagamento for aprovado, o pedido vai para a {loja} e abre uma conversa no WhatsApp com o resumo.</p>
          <textarea name="observacao" rows={2} maxLength={500} placeholder="Observações (opcional)" className={campo} />
        </section>
      </div>

      <aside className="vidro h-fit space-y-2 rounded-3xl p-5 lg:sticky lg:top-24">
        <div className="flex justify-between text-sm">
          <span className="text-suave">Subtotal</span>
          <span>{reais(subtotal)}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-suave">Entrega</span>
          <span>{taxa ? reais(taxa) : "—"}</span>
        </div>
        <div className="flex justify-between border-t border-white/10 pt-3 font-display text-xl font-semibold">
          <span>Total</span>
          <span className="text-marca">{reais(total)}</span>
        </div>
        {faltaMinimo > 0 && <p className="text-xs text-orange-400">Faltam {reais(faltaMinimo)} para o pedido mínimo.</p>}
        {erro && <p className="rounded-lg bg-red-500/10 p-2 text-sm text-red-400">{erro}</p>}
        <button
          disabled={pendente || faltaMinimo > 0}
          className="mt-2 w-full rounded-2xl bg-marca py-4 font-semibold text-black transition hover:bg-marca-forte disabled:opacity-50"
        >
          {pendente ? "Gerando pagamento…" : "Ir para o pagamento"}
        </button>
        <p className="text-center text-[11px] text-suave">Ao pedir, você confirma ter 18 anos ou mais.</p>
      </aside>
    </form>
  );
}
