import { ROTULO_PAPEL, type Loja, type Membro, type PapelEquipe } from "@/lib/tipos";
import { AcoesMembro, FormConvite } from "./equipe";
import { Painel, dataHora } from "./ui";

const PAPEIS_FILIAL: PapelEquipe[] = ["gerente", "vendedor", "estoquista", "entregador"];
const TODOS: PapelEquipe[] = ["admin_matriz", "admin_filial", ...PAPEIS_FILIAL];

export function PainelEquipe({ membros, lojas, lojaFixa, matriz, eu }: { membros: Membro[]; lojas: Loja[]; lojaFixa?: Loja; matriz: boolean; eu: string | null }) {
  const papeis = matriz ? TODOS : PAPEIS_FILIAL;
  const nomeLoja = (id: string | null) => (id ? (lojas.find((l) => l.id === id)?.nome ?? "?") : "Matriz");
  const grupos = lojaFixa ? [lojaFixa.id] : [null, ...lojas.filter((l) => l.tipo === "filial").map((l) => l.id)];

  return (
    <div className="grid gap-6 2xl:grid-cols-[380px_1fr]">
      <Painel titulo="Convidar funcionário" className="h-fit">
        <FormConvite papeis={papeis} lojas={lojas} lojaFixa={lojaFixa} />
        <p className="mt-4 text-xs text-suave">A pessoa recebe um e-mail, cria a própria senha e entra já com o acesso do papel escolhido. Ninguém mais vê ou digita a senha dela.</p>
      </Painel>
      <div className="space-y-6">
        {grupos.map((g) => {
          const lista = membros.filter((m) => m.loja_id === g);
          if (!lista.length && g === null) return null;
          return (
            <Painel key={g ?? "matriz"} titulo={`${nomeLoja(g)} · ${lista.filter((m) => m.ativo).length}`}>
              {lista.length === 0 ? (
                <p className="text-sm text-suave">Ninguém cadastrado ainda.</p>
              ) : (
                <ul className="divide-y divide-white/[0.05]">
                  {lista.map((m) => {
                    const minha = m.user_id === eu;
                    const editavel = !minha && (matriz || PAPEIS_FILIAL.includes(m.papel));
                    return (
                      <li key={m.user_id} className={`flex flex-wrap items-center gap-3 py-2.5 text-sm ${m.ativo ? "" : "opacity-50"}`}>
                        <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/[0.07] text-xs font-semibold">
                          {m.nome
                            .split(" ")
                            .map((x) => x[0])
                            .slice(0, 2)
                            .join("")}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="truncate">
                            {m.nome} {minha && <span className="text-xs text-suave">(você)</span>}
                          </div>
                          <div className="truncate text-xs text-suave">
                            {ROTULO_PAPEL[m.papel]} · {m.email ?? "sem e-mail"} · desde {dataHora(m.created_at).split(",")[0]}
                            {m.pendente && <span className="ml-1.5 rounded-full bg-orange-400/15 px-1.5 text-[10px] text-orange-300">convite pendente</span>}
                            {!m.ativo && <span className="ml-1.5 rounded-full bg-red-500/15 px-1.5 text-[10px] text-red-300">bloqueado</span>}
                          </div>
                        </div>
                        <AcoesMembro m={m} papeis={papeis} lojas={lojas} podeMudarFilial={matriz} editavel={editavel} />
                      </li>
                    );
                  })}
                </ul>
              )}
            </Painel>
          );
        })}
      </div>
    </div>
  );
}
