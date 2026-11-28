import Link from "next/link";
import { exigirEquipe } from "@/lib/auth";

export const dynamic = "force-dynamic";

const MENU = [
  { href: "/admin", rotulo: "Visão geral", icone: "📊" },
  { href: "/admin/pedidos", rotulo: "Pedidos", icone: "🧾" },
  { href: "/admin/estoque", rotulo: "Estoque", icone: "📦" },
  { href: "/pdv", rotulo: "Abrir PDV", icone: "🖥️" },
  { href: "/", rotulo: "Ver loja", icone: "🛍️" },
];

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const s = await exigirEquipe(["dono", "gerente", "estoquista", "vendedor"]);
  return (
    <div className="flex min-h-screen flex-col sm:flex-row">
      <aside className="border-b border-borda bg-superficie sm:w-56 sm:border-b-0 sm:border-r">
        <div className="flex items-center gap-2 p-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icons/logo.svg" alt="" className="h-8 w-8 rounded-lg" />
          <div className="leading-tight">
            <div className="text-sm font-bold">Painel da adega</div>
            <div className="text-xs text-suave">
              {s.nome} · {s.papel}
            </div>
          </div>
        </div>
        <nav className="scroll-x flex gap-1 overflow-x-auto px-2 pb-2 sm:flex-col sm:overflow-visible">
          {MENU.map((m) => (
            <Link key={m.href} href={m.href} className="whitespace-nowrap rounded-lg px-3 py-2 text-sm hover:bg-borda">
              {m.icone} {m.rotulo}
            </Link>
          ))}
        </nav>
        {s.demo && <p className="m-3 rounded-lg bg-marca/10 p-2 text-xs text-marca">Modo demonstração — conecte o Supabase para dados reais.</p>}
      </aside>
      <main className="flex-1 p-4 sm:p-8">{children}</main>
    </div>
  );
}
