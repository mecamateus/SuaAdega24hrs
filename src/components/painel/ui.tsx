import Link from "next/link";
import type { ReactNode } from "react";
import { reais } from "@/lib/formatar";

export function Titulo({ children, acao, sub }: { children: ReactNode; acao?: ReactNode; sub?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">{children}</h1>
        {sub && <p className="mt-1 text-sm text-suave">{sub}</p>}
      </div>
      {acao}
    </div>
  );
}

export function Indicador({ rotulo, valor, detalhe, href, destaque }: { rotulo: string; valor: string; detalhe?: string; href?: string; destaque?: boolean }) {
  const corpo = (
    <div className={`vidro h-full rounded-2xl p-4 transition ${href ? "hover:border-white/20" : ""}`}>
      <div className="text-xs text-suave">{rotulo}</div>
      <div className={`mt-1 font-display text-2xl font-semibold ${destaque ? "text-marca" : ""}`}>{valor}</div>
      {detalhe && <div className="mt-0.5 text-xs text-suave">{detalhe}</div>}
    </div>
  );
  return href ? <Link href={href}>{corpo}</Link> : corpo;
}

export function Painel({ titulo, acao, children, className = "" }: { titulo?: ReactNode; acao?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`vidro rounded-3xl p-4 sm:p-5 ${className}`}>
      {(titulo || acao) && (
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="font-display text-lg font-semibold">{titulo}</h2>
          {acao}
        </div>
      )}
      {children}
    </section>
  );
}

/** Faturamento dos últimos 7 dias (barras simples) */
export function BarrasDias({ dias }: { dias: { dia: string; total: number; pedidos: number }[] }) {
  const max = Math.max(1, ...dias.map((d) => d.total));
  return (
    <div className="flex h-40 items-end gap-2">
      {dias.map((d, i) => {
        const data = new Date(d.dia + "T12:00:00");
        return (
          <div key={d.dia} className="group flex h-full flex-1 flex-col items-center justify-end gap-1">
            <span className="text-[10px] text-suave opacity-0 transition group-hover:opacity-100">{reais(d.total)}</span>
            <div
              className={`w-full rounded-t-lg ${i === dias.length - 1 ? "bg-marca" : "bg-white/15 group-hover:bg-white/25"}`}
              style={{ height: `${Math.max(3, (d.total / max) * 100)}%` }}
              title={`${reais(d.total)} · ${d.pedidos} pedidos`}
            />
            <span className="text-[11px] text-suave">{i === dias.length - 1 ? "hoje" : data.toLocaleDateString("pt-BR", { weekday: "short" }).replace(".", "")}</span>
          </div>
        );
      })}
    </div>
  );
}

const COR_STATUS: Record<string, string> = {
  pendente: "bg-white/10 text-white/80",
  aguardando: "bg-orange-400/15 text-orange-300",
  confirmado: "bg-sky-400/15 text-sky-300",
  em_preparo: "bg-amber-400/15 text-amber-300",
  pronto: "bg-emerald-400/15 text-emerald-300",
  em_rota: "bg-violet-400/15 text-violet-300",
  entregue: "bg-white/[0.06] text-suave",
  cancelado: "bg-red-500/10 text-red-300",
  pago: "bg-emerald-400/15 text-emerald-300",
  enviada: "bg-sky-400/15 text-sky-300",
  recebida: "bg-emerald-400/15 text-emerald-300",
  recusada: "bg-red-500/10 text-red-300",
  cancelada: "bg-white/[0.06] text-suave",
  recusado: "bg-red-500/10 text-red-300",
  expirado: "bg-white/[0.06] text-suave",
};

export function Selo({ tipo, children }: { tipo: string; children: ReactNode }) {
  return <span className={`inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-medium ${COR_STATUS[tipo] ?? "bg-white/10"}`}>{children}</span>;
}

export const hora = (iso: string) => new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" });
export const dataHora = (iso: string) =>
  new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" });
