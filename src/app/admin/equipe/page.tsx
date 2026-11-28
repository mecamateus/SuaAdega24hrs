import { exigirPainelFilial } from "@/lib/auth";
import { listarLojas, listarMembros } from "@/lib/dados";
import { PainelEquipe } from "@/components/painel/equipe-painel";
import { Titulo } from "@/components/painel/ui";

export const metadata = { title: "Equipe da filial" };

export default async function EquipeFilial() {
  const lojas = await listarLojas();
  const { sessao, loja } = await exigirPainelFilial(lojas, "/admin/equipe");
  const membros = await listarMembros({ lojaId: loja.id });
  return (
    <div className="space-y-6">
      <Titulo sub="Gerentes, caixas, estoquistas e entregadores desta filial">Equipe</Titulo>
      <PainelEquipe membros={membros} lojas={lojas} lojaFixa={loja} matriz={sessao.matriz} eu={sessao.userId ?? `u-${sessao.autor}`} />
    </div>
  );
}
