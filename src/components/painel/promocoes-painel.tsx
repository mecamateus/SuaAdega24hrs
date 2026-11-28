import { reais } from "@/lib/formatar";
import { ROTULO_MOTIVO, promocaoAtiva, type Loja, type Produto, type Promocao } from "@/lib/tipos";
import { EncerrarPromocao, FormPromocao } from "./promocoes";
import { Painel, Selo, dataHora } from "./ui";

const dia = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", timeZone: "America/Sao_Paulo" });

/**
 * Tela de promoções (matriz e filial). `lojaFixa` = painel da filial: cria só para ela e
 * enxerga as da rede que valem nela (sem poder encerrar essas).
 */
export function PainelPromocoes({
  promocoes,
  produtos,
  lojas,
  lojaFixa,
  agora,
}: {
  promocoes: Promocao[];
  produtos: Produto[];
  lojas: Loja[];
  lojaFixa?: Loja;
  agora: string;
}) {
  const nomeLoja = (id: string | null) => (id ? (lojas.find((l) => l.id === id)?.nome.replace("Filial ", "") ?? "?") : "Todas as filiais");
  const ativas = promocoes.filter((p) => promocaoAtiva(p, agora));
  const encerradas = promocoes.filter((p) => !promocaoAtiva(p, agora)).slice(0, 40);
  const escopos = lojaFixa
    ? [{ valor: lojaFixa.id, rotulo: lojaFixa.nome }]
    : [{ valor: "rede", rotulo: "Todas as filiais" }, ...lojas.filter((l) => l.tipo === "filial" && l.ativo).map((l) => ({ valor: l.id, rotulo: l.nome }))];
  const simples = produtos.map((p) => ({ id: p.id, nome: p.nome, sku: p.sku, estoque: p.estoque, minimo: p.estoque_minimo, preco: p.preco }));
  const unidades = ativas.reduce((t, p) => t + p.quantidade - p.vendidas, 0);

  return (
    <div className="grid gap-6 2xl:grid-cols-[400px_1fr]">
      <Painel titulo="Nova promoção" className="h-fit">
        <FormPromocao produtos={simples} escopos={escopos} />
      </Painel>

      <div className="space-y-6">
        <Painel titulo={`Valendo agora (${ativas.length})`} acao={<span className="text-xs text-suave">{unidades} unidades ainda no preço promocional</span>}>
          {ativas.length === 0 ? (
            <p className="text-sm text-suave">Nenhuma promoção ativa.</p>
          ) : (
            <div className="-mx-4 overflow-x-auto sm:-mx-5">
              <table className="w-full min-w-[720px] text-sm">
                <thead className="text-left text-xs text-suave">
                  <tr className="border-b border-white/[0.06]">
                    <th className="px-4 py-2 font-medium sm:px-5">Produto</th>
                    <th className="px-2 py-2 font-medium">Onde</th>
                    <th className="px-2 py-2 text-right font-medium">Preço</th>
                    <th className="px-2 py-2 font-medium">Lote</th>
                    <th className="px-2 py-2 font-medium">Até</th>
                    <th className="px-4 py-2 sm:px-5" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.04]">
                  {ativas.map((p) => {
                    const pct = Math.round((p.vendidas / p.quantidade) * 100);
                    const restam = p.quantidade - p.vendidas;
                    const podeEncerrar = !lojaFixa || p.loja_id === lojaFixa.id;
                    return (
                      <tr key={p.id} className="hover:bg-white/[0.02]">
                        <td className="px-4 py-2.5 sm:px-5">
                          <span className="mr-2 font-mono text-[11px] text-suave">{p.sku}</span>
                          {p.produto}
                        </td>
                        <td className="px-2 py-2.5 text-suave">{nomeLoja(p.loja_id)}</td>
                        <td className="whitespace-nowrap px-2 py-2.5 text-right">
                          <span className="mr-1.5 text-xs text-white/35 line-through">{reais(p.preco_normal)}</span>
                          <span className="font-semibold text-marca">{reais(p.preco)}</span>
                          <span className="ml-1.5 text-[11px] text-emerald-300">-{Math.round((1 - p.preco / p.preco_normal) * 100)}%</span>
                        </td>
                        <td className="min-w-40 px-2 py-2.5">
                          <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.07]">
                            <div className={`h-full rounded-full ${pct >= 80 ? "bg-orange-400" : "bg-marca"}`} style={{ width: `${pct}%` }} />
                          </div>
                          <div className={`mt-1 text-[11px] ${restam <= p.quantidade * 0.2 ? "text-orange-300" : "text-suave"}`}>
                            {p.vendidas} de {p.quantidade} vendidas · restam {restam}
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-2 py-2.5 text-suave">{p.fim ? dia(p.fim) : "acabar o lote"}</td>
                        <td className="px-4 py-2.5 text-right sm:px-5">{podeEncerrar ? <EncerrarPromocao id={p.id} nome={p.produto} /> : <span className="text-[11px] text-suave">da matriz</span>}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Painel>

        {encerradas.length > 0 && (
          <Painel titulo="Encerradas">
            <ul className="space-y-1.5 text-sm">
              {encerradas.map((p) => {
                const motivo = p.motivo_encerramento ?? (p.vendidas >= p.quantidade ? "esgotada" : p.fim && p.fim <= agora ? "prazo" : null);
                return (
                  <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.04] pb-1.5">
                    <span className="min-w-0 truncate">
                      {p.produto} <span className="text-xs text-suave">· {nomeLoja(p.loja_id)} · {reais(p.preco)} · {p.vendidas}/{p.quantidade} vendidas</span>
                    </span>
                    <span className="flex items-center gap-2 text-xs text-suave">
                      {motivo && <Selo tipo={motivo === "esgotada" ? "pago" : "cancelada"}>{ROTULO_MOTIVO[motivo]}</Selo>}
                      {dataHora(p.encerrada_em ?? p.fim ?? p.created_at)}
                    </span>
                  </li>
                );
              })}
            </ul>
          </Painel>
        )}
      </div>
    </div>
  );
}
