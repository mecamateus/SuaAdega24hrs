import { exigirPainelFilial } from "@/lib/auth";
import { agoraIso, listarLojas, listarPromocoes, produtosDaLoja } from "@/lib/dados";
import { AutoAtualizar } from "@/components/painel/auto-atualizar";
import { PainelPromocoes } from "@/components/painel/promocoes-painel";
import { Titulo } from "@/components/painel/ui";

export const metadata = { title: "Promoções da filial" };

export default async function PromocoesFilial() {
  const lojas = await listarLojas();
  const { loja } = await exigirPainelFilial(lojas, "/admin/promocoes");
  const [promocoes, produtos] = await Promise.all([listarPromocoes({ lojaId: loja.id }), produtosDaLoja(loja.id)]);
  return (
    <div className="space-y-6">
      <Titulo sub="Promoções desta filial e as da matriz que valem aqui." acao={<AutoAtualizar tabelas={["promocoes"]} />}>
        Promoções
      </Titulo>
      <PainelPromocoes promocoes={promocoes} produtos={produtos} lojas={lojas} lojaFixa={loja} agora={agoraIso()} />
    </div>
  );
}
