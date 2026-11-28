import Link from "next/link";
import { exigirPainelFilial } from "@/lib/auth";
import { listarLojas, listarSolicitacoes } from "@/lib/dados";
import { ROTULO_SOLICITACAO } from "@/lib/tipos";
import { AutoAtualizar } from "@/components/painel/auto-atualizar";
import { AcoesFilial } from "@/components/painel/solicitacao";
import { Selo, Titulo, dataHora } from "@/components/painel/ui";

export const metadata = { title: "Reposição da matriz" };

export default async function ReposicaoFilial() {
  const { loja } = await exigirPainelFilial(await listarLojas(), "/admin/reposicao");
  const solicitacoes = await listarSolicitacoes({ lojaId: loja.id });

  return (
    <div className="space-y-6">
      <Titulo
        sub="Pedido → matriz aprova e envia (sai do estoque dela) → você confirma o recebimento (entra no seu)"
        acao={
          <div className="flex items-center gap-4">
            <AutoAtualizar tabelas={["solicitacoes_estoque"]} />
            <Link href="/admin/estoque?filtro=baixo#solicitar" className="rounded-full bg-marca px-4 py-2 text-sm font-semibold text-black">
              Nova solicitação
            </Link>
          </div>
        }
      >
        Reposição da matriz
      </Titulo>
      {solicitacoes.length === 0 && <p className="text-sm text-suave">Nenhuma solicitação ainda.</p>}
      <div className="grid gap-4 lg:grid-cols-2">
        {solicitacoes.map((s) => (
          <article key={s.id} className="vidro rounded-3xl p-5">
            <header className="flex items-start justify-between gap-3">
              <div>
                <div className="font-display text-lg font-semibold">Solicitação #{s.numero}</div>
                <div className="text-xs text-suave">
                  pedida {dataHora(s.created_at)}
                  {s.enviada_em && ` · enviada ${dataHora(s.enviada_em)}`}
                  {s.recebida_em && ` · recebida ${dataHora(s.recebida_em)}`}
                </div>
              </div>
              <Selo tipo={s.status}>{ROTULO_SOLICITACAO[s.status]}</Selo>
            </header>
            <ul className="my-3 space-y-1 text-sm">
              {s.itens.map((i) => (
                <li key={i.produto_id} className="flex justify-between gap-3">
                  <span className="truncate">{i.nome}</span>
                  <span className="shrink-0 text-suave">
                    {i.enviada != null && i.enviada !== i.quantidade ? (
                      <>
                        <span className="text-orange-300">{i.enviada}</span> de {i.quantidade}
                      </>
                    ) : (
                      `${i.quantidade} un.`
                    )}
                  </span>
                </li>
              ))}
            </ul>
            {s.observacao && <p className="text-xs text-suave">Sua nota: “{s.observacao}”</p>}
            {s.resposta && <p className="mt-1 text-xs text-sky-300">Matriz: “{s.resposta}”</p>}
            <div className="mt-3 flex justify-end">
              <AcoesFilial s={s} />
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
