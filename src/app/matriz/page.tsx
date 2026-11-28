import Link from "next/link";
import { escolherLojaPainel } from "@/app/actions/sessao";
import { exigirMatriz } from "@/lib/auth";
import { listarCompras, listarLojas, listarPedidos, listarSolicitacoes, movimentacoes, resumir, saldosPorLoja } from "@/lib/dados";
import { reais } from "@/lib/formatar";
import { AutoAtualizar } from "@/components/painel/auto-atualizar";
import { BarrasDias, Indicador, Painel, Titulo } from "@/components/painel/ui";

export const metadata = { title: "Matriz — visão geral" };

export default async function MatrizHome() {
  await exigirMatriz();
  const [lojas, pedidos, solicitacoes, saldos, compras, movs] = await Promise.all([
    listarLojas(),
    listarPedidos({ desdeDias: 7, limite: 5000 }),
    listarSolicitacoes(),
    saldosPorLoja(),
    listarCompras({ desdeDias: 7 }),
    movimentacoes(null, 300, { semVendas: true, desdeDias: 7 }),
  ]);
  const perdas = movs.filter((m) => m.tipo === "perda").reduce((t, m) => t - m.quantidade, 0);
  const novos = compras.flatMap((c) => c.itens.filter((i) => i.produto_novo)).length;
  const filiais = lojas.filter((l) => l.tipo === "filial");
  const geral = resumir(pedidos);
  const porFilial = filiais.map((l) => {
    const r = resumir(pedidos.filter((p) => p.loja_id === l.id));
    let baixo = 0;
    let zerado = 0;
    for (const [, m] of saldos) {
      const s = m.get(l.id);
      if (s && s.q <= s.min) baixo++;
      if (s && s.q === 0) zerado++;
    }
    return { l, r, baixo, zerado };
  });
  const maxSemana = Math.max(1, ...porFilial.map((f) => f.r.semana.faturamento));
  const pendentes = solicitacoes.filter((s) => s.status === "pendente");
  const emTransito = solicitacoes.filter((s) => s.status === "enviada").length;

  return (
    <div className="space-y-6">
      <Titulo sub={`${filiais.filter((f) => f.ativo).length} filiais ativas`} acao={<AutoAtualizar tabelas={["pedidos", "solicitacoes_estoque"]} />}>
        Visão geral da rede
      </Titulo>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Indicador rotulo="Faturamento hoje (rede)" valor={reais(geral.hoje.faturamento)} destaque />
        <Indicador rotulo="Pedidos hoje" valor={String(geral.hoje.pedidos)} detalhe={`${geral.emAndamento} em andamento agora`} href="/matriz/pedidos" />
        <Indicador rotulo="Últimos 7 dias" valor={reais(geral.semana.faturamento)} detalhe={`${geral.semana.pedidos} pedidos`} />
        <Indicador rotulo="Reposições pendentes" valor={String(pendentes.length)} detalhe={`${emTransito} em trânsito`} href="/matriz/reposicao" />
      </div>

      <Link href="/matriz/atividade" className="vidro-leve flex flex-wrap items-center gap-x-6 gap-y-1 rounded-2xl px-4 py-3 text-sm transition hover:bg-white/[0.06]">
        <span className="font-medium">Filiais nos últimos 7 dias</span>
        <span className="text-suave">
          {compras.length} compras locais · <span className="text-white">{reais(compras.reduce((t, c) => t + c.valor_total, 0))}</span>
        </span>
        <span className="text-suave">{novos} produtos novos cadastrados</span>
        <span className={perdas ? "text-red-300" : "text-suave"}>{perdas} un. de perda</span>
        <span className="ml-auto text-xs text-marca">ver atividade →</span>
      </Link>

      <div className="grid gap-6 xl:grid-cols-[1fr_1.2fr]">
        <Painel titulo="Faturamento da rede · 7 dias">
          <BarrasDias dias={geral.dias} />
        </Painel>
        <Painel titulo="Filiais" acao={<Link href="/matriz/filiais" className="text-xs text-marca hover:underline">gerenciar</Link>}>
          <div className="space-y-3">
            {porFilial.map(({ l, r, baixo, zerado }) => (
              <div key={l.id} className="vidro-leve rounded-2xl p-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="truncate font-medium">
                      {l.nome} {!l.ativo && <span className="text-xs text-red-300">(inativa)</span>}
                    </div>
                    <div className="text-xs text-suave">
                      hoje {reais(r.hoje.faturamento)} · {r.hoje.pedidos} pedidos · {r.emAndamento} na fila
                    </div>
                  </div>
                  <form action={escolherLojaPainel.bind(null, l.slug, "/admin")}>
                    <button className="rounded-full border border-white/10 px-3 py-1 text-xs text-white/80 hover:bg-white/[0.06]">abrir painel</button>
                  </form>
                </div>
                <div className="mt-2 flex items-center gap-3">
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
                    <div className="h-full rounded-full bg-marca" style={{ width: `${(r.semana.faturamento / maxSemana) * 100}%` }} />
                  </div>
                  <span className="w-24 text-right text-xs">{reais(r.semana.faturamento)}</span>
                </div>
                <div className={`mt-1 text-xs ${zerado ? "text-red-300" : baixo ? "text-orange-300" : "text-suave"}`}>
                  {baixo} itens abaixo do mínimo{zerado ? ` · ${zerado} esgotados` : ""}
                </div>
              </div>
            ))}
          </div>
        </Painel>
      </div>

      {pendentes.length > 0 && (
        <Painel titulo="Aguardando sua aprovação" acao={<Link href="/matriz/reposicao" className="rounded-full bg-marca px-4 py-1.5 text-xs font-semibold text-black">atender</Link>}>
          <ul className="space-y-2 text-sm">
            {pendentes.map((s) => (
              <li key={s.id} className="flex justify-between gap-3">
                <span>
                  #{s.numero} · {lojas.find((l) => l.id === s.loja_id)?.nome}
                </span>
                <span className="text-suave">
                  {s.itens.length} produtos · {s.itens.reduce((t, i) => t + i.quantidade, 0)} un.
                </span>
              </li>
            ))}
          </ul>
        </Painel>
      )}
    </div>
  );
}
