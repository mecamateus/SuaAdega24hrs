"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Check, Copy, CreditCard, Loader2, MessageCircle, QrCode, ShieldCheck, Smartphone, XCircle } from "lucide-react";
import { simularPagamento, situacaoPedido } from "@/app/actions/pedidos";
import { reais } from "@/lib/formatar";
import { ROTULO_PAGAMENTO, ROTULO_STATUS, type Pedido } from "@/lib/tipos";

interface Props {
  pedido: Pedido;
  lojaNome: string;
  qr: string | null;
  whatsapp: string | null;
  simulado: boolean;
}

function useRelogio(expira: string | null) {
  const [agora, setAgora] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setAgora(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  if (!expira) return null;
  const s = Math.max(0, Math.floor((new Date(expira).getTime() - agora) / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

export function TelaPedido({ pedido, lojaNome, qr, whatsapp, simulado }: Props) {
  const router = useRouter();
  const [pg, setPg] = useState(pedido.status_pagamento);
  const [status, setStatus] = useState(pedido.status);
  const [pendente, iniciar] = useTransition();
  const [erro, setErro] = useState<string | null>(null);
  const [copiado, setCopiado] = useState(false);
  const relogio = useRelogio(pedido.expira_em);

  // acompanha a confirmação do pagamento e o andamento do pedido
  useEffect(() => {
    if (pg === "recusado" || pg === "expirado" || status === "entregue" || status === "cancelado") return;
    const t = setInterval(async () => {
      const s = await situacaoPedido(pedido.id);
      if (!s) return;
      setPg(s.pagamento);
      setStatus(s.status);
    }, 4000);
    return () => clearInterval(t);
  }, [pedido.id, pg, status]);

  // Demonstração: todo pagamento que chega à etapa final é aprovado. O Pix confirma sozinho em alguns segundos.
  const [confirmaEm, setConfirmaEm] = useState(simulado && pedido.forma_pagamento === "pix" && pg === "aguardando" ? 6 : null);
  useEffect(() => {
    if (confirmaEm == null || pendente) return;
    const t = setTimeout(() => (confirmaEm <= 1 ? pagar(true, false) : setConfirmaEm(confirmaEm - 1)), 1000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [confirmaEm, pendente]);

  /** abre o WhatsApp numa aba já reservada no clique (o navegador bloqueia pop-up fora do clique) */
  function pagar(aprovado = true, doClique = true) {
    setErro(null);
    setConfirmaEm(null);
    const aba = aprovado && whatsapp && doClique ? window.open("about:blank", "_blank") : null;
    iniciar(async () => {
      const r = await simularPagamento(pedido.id, aprovado);
      if (!r.ok) {
        aba?.close();
        return setErro(r.erro ?? "Não foi possível pagar");
      }
      setPg(aprovado ? "pago" : "recusado");
      setStatus(aprovado ? "confirmado" : "cancelado");
      if (aba && whatsapp) aba.location.href = whatsapp;
      router.refresh();
    });
  }

  const resumo = (
    <div className="vidro-leve rounded-2xl p-4 text-sm">
      <ul className="space-y-1">
        {pedido.itens.map((i, k) => (
          <li key={k} className="flex justify-between gap-3">
            <span className="truncate">
              {i.quantidade}× {i.nome} {i.gelada && <span className="text-gelado">❄</span>}
              {i.promocao_id && <span className="ml-1 rounded-full bg-marca/15 px-1.5 text-[10px] text-marca">promoção</span>}
            </span>
            <span className="shrink-0 text-suave">{reais(i.preco_unitario * i.quantidade)}</span>
          </li>
        ))}
      </ul>
      <div className="mt-3 space-y-0.5 border-t border-white/10 pt-3 text-xs text-suave">
        {pedido.taxa_entrega > 0 && (
          <div className="flex justify-between">
            <span>Entrega</span>
            <span>{reais(pedido.taxa_entrega)}</span>
          </div>
        )}
        <div className="flex justify-between font-display text-lg font-semibold text-texto">
          <span>Total</span>
          <span className="text-marca">{reais(pedido.total)}</span>
        </div>
      </div>
    </div>
  );

  // ---------- pago ----------
  if (pg === "pago" || pg === "nao_se_aplica") {
    return (
      <div className="vidro mx-auto mt-6 max-w-md space-y-5 rounded-[2rem] p-7 text-center">
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-emerald-400/15">
          <Check className="h-8 w-8 text-emerald-400" />
        </div>
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight">Pagamento aprovado!</h1>
          <p className="mt-2 text-suave">
            Pedido <strong className="text-texto">#{pedido.numero}</strong> · {lojaNome}
          </p>
          <p className="mt-3 inline-block rounded-full bg-amber-400/15 px-3 py-1 text-sm text-amber-300">{status === "confirmado" ? "Em preparação" : ROTULO_STATUS[status]}</p>
        </div>
        {whatsapp && (
          <a href={whatsapp} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-2 rounded-2xl bg-emerald-400 py-4 font-semibold text-black transition hover:bg-emerald-300">
            <MessageCircle className="h-5 w-5" /> Enviar pedido no WhatsApp da loja
          </a>
        )}
        <p className="text-xs text-suave">A conversa abre com a lista de itens e o pedido em preparação. É só tocar em enviar.</p>
        <div className="text-left">{resumo}</div>
        <Link href="/" className="block rounded-2xl border border-white/10 bg-white/[0.04] py-3 text-sm font-medium">
          Voltar para a loja
        </Link>
      </div>
    );
  }

  // ---------- recusado / expirado ----------
  if (pg !== "aguardando") {
    return (
      <div className="vidro mx-auto mt-6 max-w-md space-y-4 rounded-[2rem] p-7 text-center">
        <XCircle className="mx-auto h-12 w-12 text-red-400" />
        <h1 className="font-display text-2xl font-semibold">{pg === "expirado" ? "O tempo para pagar acabou" : "Pagamento não aprovado"}</h1>
        <p className="text-sm text-suave">Os itens voltaram para o estoque. Você pode montar o pedido de novo.</p>
        <Link href="/" className="block rounded-2xl bg-marca py-3.5 font-semibold text-black">
          Voltar para a loja
        </Link>
      </div>
    );
  }

  // ---------- aguardando pagamento ----------
  return (
    <div className="mx-auto mt-4 grid max-w-4xl gap-6 lg:grid-cols-[1fr_340px]">
      <section className="vidro space-y-5 rounded-[2rem] p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-semibold tracking-tight">Pague para confirmar</h1>
            <p className="text-sm text-suave">
              Pedido #{pedido.numero} · {lojaNome} · {ROTULO_PAGAMENTO[pedido.forma_pagamento]}
            </p>
          </div>
          {relogio && <span className="rounded-full bg-orange-400/15 px-3 py-1 font-mono text-sm text-orange-300">{relogio}</span>}
        </div>

        {pedido.forma_pagamento === "pix" && pedido.pix_copia_cola && (
          <div className="space-y-4">
            <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
              {qr && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={qr} alt="QR Code Pix" className="h-52 w-52 rounded-2xl bg-white p-2" />
              )}
              <ol className="space-y-2 text-sm text-white/80">
                <li className="flex gap-2">
                  <QrCode className="mt-0.5 h-4 w-4 shrink-0 text-marca" /> Abra o app do seu banco e escolha pagar com Pix.
                </li>
                <li className="flex gap-2">
                  <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-marca" /> Escaneie o QR Code ou cole o código abaixo.
                </li>
                <li className="flex gap-2">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-marca" /> A confirmação aparece aqui sozinha.
                </li>
              </ol>
            </div>
            <div>
              <div className="mb-1 text-xs text-suave">Pix copia e cola</div>
              <div className="flex gap-2">
                <input readOnly value={pedido.pix_copia_cola} className="campo truncate font-mono text-xs" onFocus={(e) => e.target.select()} />
                <button
                  onClick={async () => {
                    await navigator.clipboard.writeText(pedido.pix_copia_cola!);
                    setCopiado(true);
                    setTimeout(() => setCopiado(false), 2000);
                  }}
                  className="flex shrink-0 items-center gap-1.5 rounded-2xl bg-marca px-4 text-sm font-semibold text-black"
                >
                  {copiado ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} {copiado ? "Copiado" : "Copiar"}
                </button>
              </div>
            </div>
            <div className="flex items-center gap-2 text-sm text-suave">
              <Loader2 className="h-4 w-4 animate-spin" /> Aguardando o pagamento…
            </div>
          </div>
        )}

        {pedido.forma_pagamento === "credito" && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              pagar(true);
            }}
            className="space-y-3"
          >
            {simulado && (
              <p className="rounded-xl bg-marca/10 p-3 text-xs text-marca">
                Ambiente de demonstração: use o cartão de teste já preenchido. Os dados do cartão não saem do seu navegador.
              </p>
            )}
            <input defaultValue={simulado ? "4111 1111 1111 1111" : ""} placeholder="Número do cartão" inputMode="numeric" autoComplete="cc-number" className="campo" />
            <input defaultValue={simulado ? (pedido.cliente_nome ?? "").toUpperCase() : ""} placeholder="Nome impresso no cartão" autoComplete="cc-name" className="campo" />
            <div className="grid grid-cols-3 gap-3">
              <input defaultValue={simulado ? "12/30" : ""} placeholder="Validade" autoComplete="cc-exp" className="campo" />
              <input defaultValue={simulado ? "123" : ""} placeholder="CVV" inputMode="numeric" autoComplete="cc-csc" className="campo" />
              <select className="campo" defaultValue="1">
                {[1, 2, 3].map((n) => (
                  <option key={n} value={n}>
                    {n}× {reais(pedido.total / n)}
                  </option>
                ))}
              </select>
            </div>
            <button disabled={pendente} className="flex w-full items-center justify-center gap-2 rounded-2xl bg-marca py-4 font-semibold text-black disabled:opacity-50">
              {pendente ? <Loader2 className="h-5 w-5 animate-spin" /> : <CreditCard className="h-5 w-5" />} Pagar {reais(pedido.total)}
            </button>
          </form>
        )}

        {pedido.forma_pagamento === "nupay" && (
          <div className="space-y-4 text-center">
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-[#820ad1] font-display text-xl font-bold">nu</div>
            <p className="text-sm text-white/80">Você será levado ao app do Nubank para confirmar o pagamento de {reais(pedido.total)}, à vista ou parcelado.</p>
            <button onClick={() => pagar(true)} disabled={pendente} className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#820ad1] py-4 font-semibold text-white disabled:opacity-60">
              {pendente ? <Loader2 className="h-5 w-5 animate-spin" /> : null} Pagar com NuPay
            </button>
          </div>
        )}

        {erro && <p className="rounded-lg bg-red-500/10 p-2 text-sm text-red-400">{erro}</p>}

        {simulado && pedido.forma_pagamento === "pix" && (
          <div className="flex flex-wrap gap-2 border-t border-white/10 pt-4">
            <span className="w-full text-xs text-suave">
              Demonstração: o banco confirma o Pix {confirmaEm != null ? `em ${confirmaEm}s` : "agora"}.
            </span>
            <button onClick={() => pagar(true)} disabled={pendente} className="rounded-full bg-emerald-400 px-4 py-2 text-sm font-semibold text-black disabled:opacity-50">
              Já paguei
            </button>
          </div>
        )}
      </section>
      <aside className="space-y-3">{resumo}</aside>
    </div>
  );
}
