import { exigirMatriz } from "@/lib/auth";
import { listarLojas, listarMembros } from "@/lib/dados";
import { PainelEquipe } from "@/components/painel/equipe-painel";
import { Titulo } from "@/components/painel/ui";

export const metadata = { title: "Equipe" };

export default async function EquipeMatriz() {
  const s = await exigirMatriz();
  const [membros, lojas] = await Promise.all([listarMembros(), listarLojas()]);
  return (
    <div className="space-y-6">
      <Titulo sub="Quem acessa os painéis, o caixa e as entregas de cada filial">Equipe</Titulo>
      <PainelEquipe membros={membros} lojas={lojas} matriz eu={s.userId ?? `u-${s.autor}`} />
    </div>
  );
}
