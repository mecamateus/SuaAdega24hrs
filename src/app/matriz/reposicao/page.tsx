import { exigirMatriz } from "@/lib/auth";
import { listarLojas, listarSolicitacoes, produtosDaLoja } from "@/lib/dados";
import { ROTULO_SOLICITACAO } from "@/lib/tipos";
import { AutoAtualizar } from "@/components/painel/auto-atualizar";
import { AtenderSolicitacao } from "@/components/painel/solicitacao";
import { Painel, Selo, Titulo, dataHora } from "@/components/painel/ui";

export const metadata = { title: "Reposição das filiais" };

export default async function ReposicaoMatriz() {
  await exigirMatriz();
  const lojas = await listarLojas();
  const matriz = lojas.find((l) => l.tipo === "matriz");
  const [solicitacoes, produtos] = await Promise.all([listarSolicitacoes(), matriz ? produtosDaLoja(matriz.id) : Promise.resolve([])]);
  const saldo = Object.fromEntries(produtos.map((p) => [p.id, p.estoque]));
  const nome = (id: string) => lojas.find((l) => l.id === id)?.nome ?? "?";
  const pendentes = solicitacoes.filter((s) => s.status === "pendente");
  const historico = solicitacoes.filter((s) => s.status !== "pendente");

  return (
    <div className="space-y-6">
      <Titulo sub="Ao enviar, as quantidades saem do estoque da matriz; entram na filial quando ela confirmar o recebimento" acao={<AutoAtualizar tabelas={["solicitacoes_estoque"]} />}>
        Reposição das filiais
      </Titulo>

      {pendentes.length === 0 && <p className="vidro-leve rounded-2xl p-4 text-sm text-suave">Nenhuma solicitação pendente.</p>}
      <div className="grid gap-4 xl:grid-cols-2">
        {pendentes.map((s) => (
          <Painel
            key={s.id}
            titulo={
              <span>
                #{s.numero} · {nome(s.loja_id)}
              </span>
            }
            acao={<span className="text-xs text-suave">{dataHora(s.created_at)}</span>}
          >
            {s.observacao && <p className="mb-3 text-sm text-suave">“{s.observacao}”</p>}
            <AtenderSolicitacao s={s} saldoMatriz={saldo} />
          </Painel>
        ))}
      </div>

      {historico.length > 0 && (
        <Painel titulo="Histórico">
          <div className="-mx-4 overflow-x-auto sm:-mx-5">
            <table className="w-full min-w-[600px] text-sm">
              <thead className="text-left text-xs text-suave">
                <tr className="border-b border-white/[0.06]">
                  <th className="px-4 py-2 font-medium sm:px-5">#</th>
                  <th className="px-2 py-2 font-medium">Filial</th>
                  <th className="px-2 py-2 font-medium">Itens</th>
                  <th className="px-2 py-2 font-medium">Pedida</th>
                  <th className="px-4 py-2 text-right font-medium sm:px-5">Situação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.04]">
                {historico.map((s) => (
                  <tr key={s.id}>
                    <td className="px-4 py-2 sm:px-5">{s.numero}</td>
                    <td className="px-2 py-2">{nome(s.loja_id)}</td>
                    <td className="px-2 py-2 text-suave">
                      {s.itens.length} produtos · {s.itens.reduce((t, i) => t + (i.enviada ?? 0), 0)} un. enviadas
                    </td>
                    <td className="px-2 py-2 text-suave">{dataHora(s.created_at)}</td>
                    <td className="px-4 py-2 text-right sm:px-5">
                      <Selo tipo={s.status}>{ROTULO_SOLICITACAO[s.status]}</Selo>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Painel>
      )}
    </div>
  );
}
