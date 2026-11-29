import Link from "next/link";
import { BarChart3, CalendarRange, FileSpreadsheet, LineChart, PackageSearch, Percent, Sparkles, TrendingUp } from "lucide-react";
import { reais } from "@/lib/formatar";
import { PERIODOS, type Periodo, type Relatorio } from "@/lib/relatorios";
import { ROTULO_CANAL, ROTULO_PAGAMENTO, type Canal, type FormaPagamento } from "@/lib/tipos";
import { ExportarCsv } from "./exportar-csv";
import { Indicador, Painel } from "./ui";

const ROTULO_ENTREGA: Record<string, string> = { entrega: "Entrega", retirada: "Retirada na loja" };

export function SeletorPeriodo({ atual, base }: { atual: Periodo; base: string }) {
  return (
    <div className="flex gap-1 rounded-full bg-white/[0.05] p-1 text-sm">
      {PERIODOS.map((p) => (
        <Link
          key={p}
          href={`${base}?periodo=${p}`}
          className={`rounded-full px-3.5 py-1.5 transition ${p === atual ? "bg-marca font-semibold text-black" : "text-suave hover:text-white"}`}
        >
          {p} dias
        </Link>
      ))}
    </div>
  );
}

function Barra({ valor, max, cor = "bg-marca" }: { valor: number; max: number; cor?: string }) {
  return (
    <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
      <div className={`h-full rounded-full ${cor}`} style={{ width: `${max ? Math.max(2, (valor / max) * 100) : 0}%` }} />
    </div>
  );
}

function Distribuicao({ itens, rotulo }: { itens: { chave: string; total: number; pedidos: number }[]; rotulo: (k: string) => string }) {
  const soma = itens.reduce((s, i) => s + i.total, 0);
  if (!itens.length) return <p className="text-sm text-suave">Sem vendas no período.</p>;
  return (
    <ul className="space-y-3">
      {itens.map((i) => (
        <li key={i.chave}>
          <div className="mb-1 flex justify-between text-sm">
            <span>{rotulo(i.chave)}</span>
            <span className="text-suave">
              {Math.round((i.total / soma) * 100)}% · {i.pedidos} ped.
            </span>
          </div>
          <Barra valor={i.total} max={soma} />
        </li>
      ))}
    </ul>
  );
}

/** Dashboard de vendas reaproveitado pela filial e pela matriz. */
export function PainelRelatorios({ r, periodo, arquivo, mostrarFiliais = false }: { r: Relatorio; periodo: Periodo; arquivo: string; mostrarFiliais?: boolean }) {
  const maxDia = Math.max(1, ...r.dias.map((d) => d.total));
  const top = r.ranking.slice(0, 10);
  const maxHora = Math.max(1, ...r.horas.map((h) => h.pedidos));
  const pico = r.horas.reduce((a, b) => (b.pedidos > a.pedidos ? b : a), r.horas[0]);
  const intervalo = periodo <= 7 ? 1 : periodo <= 30 ? 5 : 15;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Indicador rotulo="Faturamento" valor={reais(r.faturamento)} detalhe={`últimos ${periodo} dias`} destaque />
        <Indicador rotulo="Pedidos pagos" valor={String(r.pedidos)} detalhe={`${(r.pedidos / periodo).toFixed(1)} por dia`} />
        <Indicador rotulo="Ticket médio" valor={reais(r.ticket)} />
        <Indicador rotulo="Itens vendidos" valor={String(r.itensVendidos)} detalhe={`${r.promoUnidades} em promoção`} />
      </div>

      <Painel
        titulo="Vendas por dia"
        acao={<ExportarCsv nome={`${arquivo}-vendas-por-dia.csv`} linhas={[["Dia", "Pedidos", "Faturamento"], ...r.dias.map((d) => [d.dia, d.pedidos, Number(d.total.toFixed(2))])]} />}
      >
        <div className="flex h-48 items-end gap-[3px]">
          {r.dias.map((d, i) => (
            <div key={d.dia} className="group relative flex h-full flex-1 flex-col items-center justify-end">
              <div
                className={`w-full rounded-t ${i === r.dias.length - 1 ? "bg-marca" : "bg-white/15 group-hover:bg-marca/60"}`}
                style={{ height: `${Math.max(2, (d.total / maxDia) * 100)}%` }}
                title={`${new Date(d.dia + "T12:00:00").toLocaleDateString("pt-BR")} · ${reais(d.total)} · ${d.pedidos} pedidos`}
              />
            </div>
          ))}
        </div>
        <div className="mt-2 flex justify-between text-[11px] text-suave">
          {r.dias
            .filter((_, i) => i % intervalo === 0 || i === r.dias.length - 1)
            .map((d) => (
              <span key={d.dia}>{new Date(d.dia + "T12:00:00").toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })}</span>
            ))}
        </div>
      </Painel>

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <Painel
          titulo="Top 10 produtos mais vendidos"
          acao={
            <ExportarCsv
              nome={`${arquivo}-ranking-produtos.csv`}
              linhas={[["Posição", "Produto", "Unidades", "Receita", "Unidades em promoção"], ...r.ranking.map((p, i) => [i + 1, p.nome, p.quantidade, Number(p.receita.toFixed(2)), p.promo])]}
            />
          }
        >
          {top.length ? (
            <ol className="space-y-2.5">
              {top.map((p, i) => (
                <li key={p.nome} className="flex items-center gap-3">
                  <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg text-xs font-bold ${i < 3 ? "bg-marca text-black" : "bg-white/[0.06] text-suave"}`}>{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex justify-between gap-2 text-sm">
                      <span className="truncate">{p.nome}</span>
                      <span className="shrink-0 font-medium">{reais(p.receita)}</span>
                    </div>
                    <div className="mt-1 flex items-center gap-2">
                      <Barra valor={p.receita} max={top[0].receita} />
                      <span className="w-14 shrink-0 text-right text-[11px] text-suave">{p.quantidade} un.</span>
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-sm text-suave">Sem vendas no período.</p>
          )}
        </Painel>

        <div className="space-y-5">
          <Painel titulo="Formas de pagamento">
            <Distribuicao itens={r.pagamentos} rotulo={(k) => ROTULO_PAGAMENTO[k as FormaPagamento] ?? k} />
          </Painel>
          <Painel titulo="Canais de venda">
            <Distribuicao itens={r.canais} rotulo={(k) => ROTULO_CANAL[k as Canal] ?? k} />
          </Painel>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Painel titulo="Horário dos pedidos" acao={pico.pedidos ? <span className="text-xs text-suave">pico às {pico.hora}h</span> : null}>
          <div className="flex h-32 items-end gap-[3px]">
            {r.horas.map((h) => (
              <div
                key={h.hora}
                className={`flex-1 rounded-t ${h.hora === pico.hora && h.pedidos ? "bg-marca" : "bg-white/15"}`}
                style={{ height: `${Math.max(2, (h.pedidos / maxHora) * 100)}%` }}
                title={`${h.hora}h · ${h.pedidos} pedidos`}
              />
            ))}
          </div>
          <div className="mt-2 flex justify-between text-[11px] text-suave">
            {[0, 6, 12, 18, 23].map((h) => (
              <span key={h}>{h}h</span>
            ))}
          </div>
        </Painel>
        <Painel titulo="Entrega × retirada">
          <Distribuicao itens={r.entrega} rotulo={(k) => ROTULO_ENTREGA[k] ?? k} />
        </Painel>
      </div>

      {mostrarFiliais && (
        <Painel
          titulo="Ranking de filiais"
          acao={
            <ExportarCsv
              nome={`${arquivo}-ranking-filiais.csv`}
              linhas={[["Filial", "Pedidos", "Faturamento", "Ticket médio"], ...r.porLoja.map((f) => [f.loja.nome, f.pedidos, Number(f.total.toFixed(2)), Number(f.ticket.toFixed(2))])]}
            />
          }
        >
          <div className="grid gap-3 sm:grid-cols-3">
            {r.porLoja.map((f, i) => (
              <div key={f.loja.id} className="rounded-2xl bg-white/[0.04] p-4">
                <div className="flex items-center justify-between text-xs text-suave">
                  <span>{i + 1}º lugar</span>
                  <span>{r.faturamento ? Math.round((f.total / r.faturamento) * 100) : 0}% da rede</span>
                </div>
                <div className="mt-1 font-semibold">{f.loja.nome.replace("Filial ", "")}</div>
                <div className="mt-2 font-display text-xl text-marca">{reais(f.total)}</div>
                <div className="text-xs text-suave">
                  {f.pedidos} pedidos · ticket {reais(f.ticket)}
                </div>
              </div>
            ))}
          </div>
        </Painel>
      )}

      <Painel titulo="Próximos relatórios possíveis">
        <p className="mb-4 text-sm text-suave">
          Com o histórico que o sistema já grava (pedidos, itens, movimentações de estoque, compras com nota e promoções), estes relatórios saem direto do banco:
        </p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[
            [TrendingUp, "Margem por produto", "Preço de venda × custo da última compra com nota fiscal."],
            [BarChart3, "Curva ABC", "Quais 20% dos produtos fazem 80% do faturamento."],
            [PackageSearch, "Giro e ruptura de estoque", "Dias de estoque restantes e produtos que mais zeram."],
            [LineChart, "Previsão de reposição", "Sugere o pedido à matriz pela média de vendas por dia."],
            [Percent, "Resultado das promoções", "Unidades e receita extra de cada lote promocional."],
            [CalendarRange, "Comparativo de períodos", "Esta semana × anterior, mês × mesmo mês do ano passado."],
            [FileSpreadsheet, "Fechamento de caixa", "Vendas do PDV por operador e forma de pagamento."],
            [Sparkles, "Clientes recorrentes", "Frequência e ticket de quem volta a comprar."],
          ].map(([I, t, d]) => {
            const Icone = I as typeof TrendingUp;
            return (
              <div key={t as string} className="flex gap-3 rounded-2xl border border-dashed border-white/10 p-3.5">
                <Icone className="mt-0.5 h-4 w-4 shrink-0 text-marca" />
                <div>
                  <div className="text-sm font-medium">{t as string}</div>
                  <div className="mt-0.5 text-xs text-suave">{d as string}</div>
                </div>
              </div>
            );
          })}
        </div>
      </Painel>
    </div>
  );
}
