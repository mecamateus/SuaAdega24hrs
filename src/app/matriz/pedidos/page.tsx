import Link from "next/link";
import { exigirMatriz } from "@/lib/auth";
import { listarLojas, listarPedidos } from "@/lib/dados";
import { reais } from "@/lib/formatar";
import { ROTULO_CANAL, ROTULO_PAGAMENTO, ROTULO_STATUS, ROTULO_STATUS_PAGAMENTO } from "@/lib/tipos";
import { AutoAtualizar } from "@/components/painel/auto-atualizar";
import { Painel, Selo, Titulo, dataHora } from "@/components/painel/ui";

export const metadata = { title: "Pedidos da rede" };

export default async function PedidosMatriz(props: PageProps<"/matriz/pedidos">) {
  await exigirMatriz();
  const sp = await props.searchParams;
  const lojas = await listarLojas();
  const filiais = lojas.filter((l) => l.tipo === "filial");
  const loja = filiais.find((l) => l.slug === sp.filial);
  const pedidos = (await listarPedidos({ lojaId: loja?.id, desdeDias: 2, limite: 300 })).reverse();
  const nome = (id: string) => lojas.find((l) => l.id === id)?.nome.replace("Filial ", "") ?? "?";

  return (
    <div className="space-y-6">
      <Titulo sub="Últimas 48 horas" acao={<AutoAtualizar />}>
        Pedidos da rede
      </Titulo>
      <div className="scroll-x flex gap-1 overflow-x-auto">
        <Link href="/matriz/pedidos" className={`whitespace-nowrap rounded-full px-4 py-1.5 text-sm ${!loja ? "bg-marca text-black" : "vidro-leve text-white/80"}`}>Todas</Link>
        {filiais.map((f) => (
          <Link key={f.id} href={`/matriz/pedidos?filial=${f.slug}`} className={`whitespace-nowrap rounded-full px-4 py-1.5 text-sm ${loja?.id === f.id ? "bg-marca text-black" : "vidro-leve text-white/80"}`}>
            {f.nome.replace("Filial ", "")}
          </Link>
        ))}
      </div>
      <Painel>
        <div className="-mx-4 overflow-x-auto sm:-mx-5">
          <table className="w-full min-w-[820px] text-sm">
            <thead className="text-left text-xs text-suave">
              <tr className="border-b border-white/[0.06]">
                <th className="px-4 py-2 font-medium sm:px-5">#</th>
                <th className="px-2 py-2 font-medium">Quando</th>
                <th className="px-2 py-2 font-medium">Filial</th>
                <th className="px-2 py-2 font-medium">Cliente</th>
                <th className="px-2 py-2 font-medium">Canal · pagamento</th>
                <th className="px-2 py-2 font-medium">Situação</th>
                <th className="px-4 py-2 text-right font-medium sm:px-5">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.04]">
              {pedidos.map((p) => (
                <tr key={p.id} className="hover:bg-white/[0.02]">
                  <td className="px-4 py-2 font-medium sm:px-5">{p.numero}</td>
                  <td className="px-2 py-2 text-suave">{dataHora(p.created_at)}</td>
                  <td className="px-2 py-2">{nome(p.loja_id)}</td>
                  <td className="px-2 py-2">{p.cliente_nome ?? "—"}</td>
                  <td className="px-2 py-2 text-suave">
                    {ROTULO_CANAL[p.canal]} · {ROTULO_PAGAMENTO[p.forma_pagamento]}
                  </td>
                  <td className="space-x-1 px-2 py-2">
                    <Selo tipo={p.status}>{ROTULO_STATUS[p.status]}</Selo>
                    {p.status_pagamento === "aguardando" && <Selo tipo="aguardando">{ROTULO_STATUS_PAGAMENTO.aguardando}</Selo>}
                  </td>
                  <td className="px-4 py-2 text-right font-semibold sm:px-5">{reais(p.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Painel>
    </div>
  );
}
