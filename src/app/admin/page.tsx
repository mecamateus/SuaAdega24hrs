import Link from "next/link";
import { carregarVitrine } from "@/lib/catalogo";
import { reais } from "@/lib/formatar";
import { supabaseServidor } from "@/lib/supabase/server";
import { ROTULO_CANAL, type Canal } from "@/lib/tipos";

export const metadata = { title: "Visão geral" };

async function vendasHoje() {
  const sb = await supabaseServidor();
  if (!sb) return { porCanal: [] as { canal: Canal; pedidos: number; faturamento: number }[], pendentes: 0 };
  const hoje = new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
  const [{ data }, { count }] = await Promise.all([
    sb.from("vendas_por_dia").select("canal, pedidos, faturamento").eq("dia", hoje),
    sb.from("pedidos").select("id", { count: "exact", head: true }).in("status", ["pendente", "confirmado", "em_preparo"]),
  ]);
  return {
    porCanal: (data ?? []).map((r) => ({ canal: r.canal as Canal, pedidos: Number(r.pedidos), faturamento: Number(r.faturamento) })),
    pendentes: count ?? 0,
  };
}

export default async function AdminHome() {
  const [{ produtos }, { porCanal, pendentes }] = await Promise.all([carregarVitrine(), vendasHoje()]);
  const faturamento = porCanal.reduce((s, r) => s + r.faturamento, 0);
  const nPedidos = porCanal.reduce((s, r) => s + r.pedidos, 0);
  const baixo = produtos.filter((p) => p.estoque <= p.estoque_minimo).sort((a, b) => a.estoque - b.estoque);
  const valorEstoque = produtos.reduce((s, p) => s + p.preco * p.estoque, 0);

  const cards = [
    { rotulo: "Faturamento hoje", valor: reais(faturamento) },
    { rotulo: "Pedidos hoje", valor: String(nPedidos) },
    { rotulo: "Ticket médio", valor: nPedidos ? reais(faturamento / nPedidos) : "—" },
    { rotulo: "Em andamento", valor: String(pendentes), href: "/admin/pedidos" },
  ];

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold">Visão geral</h1>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map((c) => (
          <div key={c.rotulo} className="rounded-2xl border border-borda bg-superficie p-4">
            <div className="text-xs text-suave">{c.rotulo}</div>
            <div className="mt-1 text-2xl font-black">{c.href ? <Link href={c.href}>{c.valor}</Link> : c.valor}</div>
          </div>
        ))}
      </div>

      <section>
        <h2 className="mb-3 font-bold">Vendas de hoje por canal</h2>
        {porCanal.length === 0 ? (
          <p className="text-sm text-suave">Nenhuma venda registrada hoje.</p>
        ) : (
          <div className="space-y-2">
            {porCanal
              .sort((a, b) => b.faturamento - a.faturamento)
              .map((r) => (
                <div key={r.canal} className="flex items-center gap-3 text-sm">
                  <span className="w-16">{ROTULO_CANAL[r.canal]}</span>
                  <div className="h-3 flex-1 overflow-hidden rounded-full bg-borda">
                    <div className="h-full bg-marca" style={{ width: `${(r.faturamento / faturamento) * 100}%` }} />
                  </div>
                  <span className="w-24 text-right">{reais(r.faturamento)}</span>
                </div>
              ))}
          </div>
        )}
      </section>

      <section>
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="font-bold">⚠️ Repor estoque ({baixo.length})</h2>
          <span className="text-xs text-suave">Estoque a preço de venda: {reais(valorEstoque)}</span>
        </div>
        {baixo.length === 0 ? (
          <p className="text-sm text-suave">Tudo acima do mínimo.</p>
        ) : (
          <ul className="divide-y divide-borda rounded-2xl border border-borda bg-superficie text-sm">
            {baixo.map((p) => (
              <li key={p.id} className="flex justify-between px-4 py-2.5">
                <span>{p.nome}</span>
                <span className={p.estoque === 0 ? "text-red-400" : "text-orange-400"}>
                  {p.estoque} / mín. {p.estoque_minimo}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
