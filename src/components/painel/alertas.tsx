"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpFromLine,
  Bell,
  Receipt,
  SlidersHorizontal,
  Truck,
  X,
} from "lucide-react";
import { marcarAlertasVistos } from "@/app/actions/alertas";
import { supabaseNavegador } from "@/lib/supabase/client";
import type { Alerta, TipoAlerta } from "@/lib/alertas";

const ICONE: Record<TipoAlerta, [React.ReactNode, string]> = {
  compra: [<Receipt key="i" />, "text-marca bg-marca/10"],
  perda: [<AlertTriangle key="i" />, "text-red-300 bg-red-500/10"],
  ajuste: [<SlidersHorizontal key="i" />, "text-amber-300 bg-amber-400/10"],
  saida: [<ArrowUpFromLine key="i" />, "text-orange-300 bg-orange-400/10"],
  entrada: [<ArrowDownToLine key="i" />, "text-emerald-300 bg-emerald-400/10"],
  reposicao: [<Truck key="i" />, "text-sky-300 bg-sky-400/10"],
};

const quando = (iso: string) => {
  const min = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (min < 1) return "agora";
  if (min < 60) return `há ${min} min`;
  if (min < 24 * 60) return `há ${Math.floor(min / 60)} h`;
  return new Date(iso).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
  });
};

function Item({
  a,
  mostrarLoja,
  onClick,
}: {
  a: Alerta;
  mostrarLoja: boolean;
  onClick?: () => void;
}) {
  const [icone, cor] = ICONE[a.tipo];
  return (
    <Link
      href={a.href}
      onClick={onClick}
      className="flex gap-3 rounded-xl p-2.5 transition hover:bg-white/[0.06]"
    >
      <span
        className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-xl [&>svg]:h-4 [&>svg]:w-4 ${cor}`}
      >
        {icone}
      </span>
      <span className="min-w-0 flex-1 text-sm">
        <span className="block">{a.titulo}</span>
        <span className="block text-xs text-suave">
          {mostrarLoja && `${a.loja} · `}
          {a.detalhe}
        </span>
      </span>
      <span className="shrink-0 text-[11px] text-suave">
        {quando(a.quando)}
      </span>
    </Link>
  );
}

/**
 * Sino de alertas de estoque: compras locais, perdas, ajustes, saídas e reposição.
 * Mostra um aviso flutuante quando chega algo novo enquanto a tela está aberta.
 */
export function SinoAlertas({
  alertas,
  visto,
  escopo,
  mostrarLoja,
}: {
  alertas: Alerta[];
  visto: string;
  escopo: string;
  mostrarLoja: boolean;
}) {
  const router = useRouter();
  const [aberto, setAberto] = useState(false);
  const [vistoLocal, setVistoLocal] = useState(visto);
  const [aviso, setAviso] = useState<Alerta | null>(null);
  const ultimo = useRef<string | null>(alertas[0]?.id ?? null);
  const novos = alertas.filter((a) => a.quando > vistoLocal).length;

  // atualiza sozinho: Realtime com banco; a cada 15s na demonstração
  useEffect(() => {
    const sb = supabaseNavegador();
    if (!sb) {
      const t = setInterval(() => router.refresh(), 15000);
      return () => clearInterval(t);
    }
    const canal = sb.channel("alertas-" + escopo);
    for (const t of [
      "movimentacoes_estoque",
      "compras",
      "solicitacoes_estoque",
    ])
      canal.on(
        "postgres_changes",
        { event: "*", schema: "public", table: t },
        () => router.refresh(),
      );
    canal.subscribe();
    return () => {
      sb.removeChannel(canal);
    };
  }, [router, escopo]);

  // chegou alerta novo desde a última renderização → aviso flutuante
  useEffect(() => {
    const topo = alertas[0];
    if (topo && topo.id !== ultimo.current && topo.quando > vistoLocal) {
      setAviso(topo);
      const t = setTimeout(() => setAviso(null), 8000);
      ultimo.current = topo.id;
      return () => clearTimeout(t);
    }
    ultimo.current = topo?.id ?? null;
  }, [alertas, vistoLocal]);

  useEffect(() => {
    if (!aberto) return;
    const fechar = (e: KeyboardEvent) => e.key === "Escape" && setAberto(false);
    window.addEventListener("keydown", fechar);
    return () => window.removeEventListener("keydown", fechar);
  }, [aberto]);

  function abrir() {
    setAberto((a) => !a);
    if (!aberto && novos) {
      setVistoLocal(new Date().toISOString());
      marcarAlertasVistos(escopo);
    }
  }

  return (
    <>
      <button
        onClick={abrir}
        className="relative grid h-9 w-9 shrink-0 place-items-center rounded-xl text-white/75 transition hover:bg-white/10 hover:text-white"
        aria-label={`Alertas de estoque${novos ? ` (${novos} novos)` : ""}`}
      >
        <Bell className="h-[18px] w-[18px]" />
        {novos > 0 && (
          <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
            {novos > 9 ? "9+" : novos}
          </span>
        )}
      </button>

      {aberto &&
        createPortal(
          <>
            <button
              className="fixed inset-0 z-40 cursor-default"
              onClick={() => setAberto(false)}
              aria-label="Fechar alertas"
            />
            <div className="fixed inset-x-3 top-16 z-50 max-h-[75vh] overflow-hidden rounded-3xl border border-white/10 bg-stone-900/95 shadow-2xl shadow-black/60 backdrop-blur-xl lg:left-72 lg:right-auto lg:top-6 lg:w-[420px]">
              <div className="flex items-center justify-between border-b border-white/[0.06] px-4 py-3">
                <div>
                  <div className="font-display font-semibold">
                    Movimentações de estoque
                  </div>
                  <div className="text-xs text-suave">
                    Compras, perdas, ajustes e reposição · últimos 3 dias
                  </div>
                </div>
                <button
                  onClick={() => setAberto(false)}
                  className="text-suave hover:text-white"
                  aria-label="Fechar"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="max-h-[60vh] overflow-y-auto p-2">
                {alertas.length === 0 && (
                  <p className="p-4 text-sm text-suave">
                    Nenhuma movimentação fora das vendas.
                  </p>
                )}
                {alertas.slice(0, 30).map((a) => (
                  <div
                    key={a.id}
                    className={
                      a.quando > visto ? "rounded-xl bg-white/[0.035]" : ""
                    }
                  >
                    <Item
                      a={a}
                      mostrarLoja={mostrarLoja}
                      onClick={() => setAberto(false)}
                    />
                  </div>
                ))}
              </div>
            </div>
          </>,
          document.body,
        )}

      {aviso &&
        !aberto &&
        createPortal(
          <div className="anim-surgir fixed bottom-4 right-4 z-50 w-[min(380px,calc(100vw-2rem))] rounded-2xl border border-marca/30 bg-stone-900/95 p-1 shadow-2xl shadow-black/60 backdrop-blur-xl">
            <div className="flex items-center justify-between px-3 pt-2 text-[11px] font-medium uppercase tracking-wider text-marca">
              Mudança no estoque
              <button
                onClick={() => setAviso(null)}
                className="text-suave hover:text-white"
                aria-label="Dispensar"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <Item
              a={aviso}
              mostrarLoja={mostrarLoja}
              onClick={() => setAviso(null)}
            />
          </div>,
          document.body,
        )}
    </>
  );
}
