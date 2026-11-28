"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut } from "lucide-react";
import type { ReactNode } from "react";
import { sair } from "@/app/actions/sessao";

export interface ItemMenu {
  href: string;
  rotulo: string;
  icone: ReactNode;
  contador?: number;
  externo?: boolean;
}

/** Estrutura comum dos painéis (filial e matriz): menu lateral de vidro + conteúdo. */
export function CascaPainel({
  titulo,
  subtitulo,
  usuario,
  menu,
  topo,
  aviso,
  alertas,
  children,
}: {
  titulo: string;
  subtitulo: string;
  usuario: string;
  menu: ItemMenu[];
  topo?: ReactNode;
  aviso?: ReactNode;
  alertas?: ReactNode;
  children: ReactNode;
}) {
  const rota = usePathname();
  const ativo = (href: string) => (href === "/admin" || href === "/matriz" ? rota === href : rota.startsWith(href));
  return (
    <div className="relative flex min-h-dvh flex-col lg:flex-row">
      <div className="ambiente" aria-hidden>
        <span />
      </div>
      <aside className="lg:sticky lg:top-0 lg:h-dvh lg:w-64 lg:shrink-0 lg:p-4">
        <div className="vidro flex h-full flex-col gap-2 rounded-none p-3 lg:rounded-3xl">
          <div className="flex items-center gap-3 px-2 py-1.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/icons/logo-24h.svg" alt="" className="h-9 w-9 rounded-xl" />
            <div className="min-w-0 flex-1 leading-tight">
              <div className="truncate font-display font-semibold">{titulo}</div>
              <div className="truncate text-xs text-suave">{subtitulo}</div>
            </div>
            {alertas}
          </div>
          {topo}
          <nav className="scroll-x -mx-1 flex gap-1 overflow-x-auto px-1 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0">
            {menu.map((m) => (
              <Link
                key={m.href}
                href={m.href}
                target={m.externo ? "_blank" : undefined}
                className={`flex items-center gap-2.5 whitespace-nowrap rounded-xl px-3 py-2 text-sm transition ${
                  ativo(m.href) ? "bg-marca/15 text-marca" : "text-white/75 hover:bg-white/[0.06] hover:text-white"
                }`}
              >
                <span className="[&>svg]:h-4 [&>svg]:w-4">{m.icone}</span>
                <span className="flex-1">{m.rotulo}</span>
                {!!m.contador && <span className="rounded-full bg-marca px-1.5 text-[11px] font-bold text-black">{m.contador}</span>}
              </Link>
            ))}
          </nav>
          <div className="mt-auto hidden space-y-2 lg:block">
            {aviso}
            <div className="flex items-center justify-between rounded-xl bg-white/[0.04] px-3 py-2">
              <span className="truncate text-xs text-suave">{usuario}</span>
              <form action={sair}>
                <button className="text-suave hover:text-white" title="Sair" aria-label="Sair">
                  <LogOut className="h-4 w-4" />
                </button>
              </form>
            </div>
          </div>
        </div>
      </aside>
      <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
    </div>
  );
}
