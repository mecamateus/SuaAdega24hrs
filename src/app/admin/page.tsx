import Link from "next/link";
import { exigirPainelFilial } from "@/lib/auth";
import { listarLojas, listarPedidos, listarSolicitacoes, produtosDaLoja, resumir } from "@/lib/dados";
import { reais } from "@/lib/formatar";
import { ROTULO_SOLICITACAO } from "@/lib/tipos";
import { AutoAtualizar } from "@/components/painel/auto-atualizar";
import { CartaoPedido } from "@/components/painel/pedido";
import { BarrasDias, Indicador, Painel, Selo, Titulo, dataHora } from "@/components/painel/ui";

export const metadata = { title: "Visão geral da filial" };

export default async function AdminHome() {
  const { loja } = await exigirPainelFilial(await listarLojas());
  const [pedidos, produtos, solicitacoes] = await Promise.all([listarPedidos({ lojaId: loja.id, desdeDias: 7 }), produtosDaLoja(loja.id), listarSolicitacoes({ lojaId: loja.id })]);
  const r = resumir(pedidos);
  const baixo = produtos.filter((p) => p.estoque <= p.estoque_minimo).sort((a, b) => a.estoque - b.estoque);
  const fila = pedidos.filter((p) => ["confirmado", "em_preparo", "pronto", "em_rota"].includes(p.status) && p.status_pagamento !== "aguardando").slice(-3).reverse();

  return (
    <div className="space-y-6">
      <Titulo sub={`Loja online: /f/${loja.slug}`} acao={<AutoAtualizar tabelas={["pedidos", "estoque", "solicitacoes_estoque"]} />}>
        Visão geral
      </Titulo>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Indicador rotulo="Faturamento hoje" valor={reais(r.hoje.faturamento)} destaque />
        <Indicador rotulo="Pedidos hoje" valor={String(r.hoje.pedidos)} detalhe={r.hoje.pedidos ? `ticket médio ${reais(r.hoje.faturamento / r.hoje.pedidos)}` : undefined} />
        <Indicador rotulo="Em andamento" valor={String(r.emAndamento)} detalhe={r.aguardandoPagamento ? `+${r.aguardandoPagamento} aguardando pagamento` : undefined} href="/admin/pedidos" />
        <Indicador rotulo="Itens para repor" valor={String(baixo.length)} detalhe={`${baixo.filter((p) => p.estoque === 0).length} esgotados`} href="/admin/estoque?filtro=baixo" />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <Painel titulo="Últimos 7 dias" acao={<span className="text-sm text-suave">{reais(r.semana.faturamento)} · {r.semana.pedidos} pedidos</span>}>
          <BarrasDias dias={r.dias} />
        </Painel>
        <Painel titulo="Reposição da matriz" acao={<Link href="/admin/reposicao" className="text-xs text-marca hover:underline">ver todas</Link>}>
          {solicitacoes.length === 0 ? (
            <p className="text-sm text-suave">Nenhuma solicitação ainda.</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {solicitacoes.slice(0, 4).map((s) => (
                <li key={s.id} className="vidro-leve flex items-center justify-between gap-2 rounded-xl px-3 py-2">
                  <span>
                    #{s.numero} · {s.itens.length} {s.itens.length === 1 ? "produto" : "produtos"} <span className="text-xs text-suave">· {dataHora(s.created_at)}</span>
                  </span>
                  <Selo tipo={s.status}>{ROTULO_SOLICITACAO[s.status]}</Selo>
                </li>
              ))}
            </ul>
          )}
        </Painel>
      </div>

      {fila.length > 0 && (
        <div>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold">Fila agora</h2>
            <Link href="/admin/pedidos" className="text-xs text-marca hover:underline">abrir pedidos</Link>
          </div>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {fila.map((p) => (
              <CartaoPedido key={p.id} p={p} />
            ))}
          </div>
        </div>
      )}

      <Painel titulo={`Estoque baixo (${baixo.length})`} acao={baixo.length > 0 && <Link href="/admin/estoque?filtro=baixo#solicitar" className="rounded-full bg-marca px-4 py-1.5 text-xs font-semibold text-black">Pedir reposição</Link>}>
        {baixo.length === 0 ? (
          <p className="text-sm text-suave">Tudo acima do mínimo.</p>
        ) : (
          <ul className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
            {baixo.slice(0, 12).map((p) => (
              <li key={p.id} className="flex justify-between border-b border-white/[0.05] py-1.5">
                <span className="truncate pr-2">{p.nome}</span>
                <span className={p.estoque === 0 ? "text-red-400" : "text-orange-300"}>
                  {p.estoque} / mín. {p.estoque_minimo}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Painel>
    </div>
  );
}
