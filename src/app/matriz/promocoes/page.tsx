import { exigirMatriz } from "@/lib/auth";
import { agoraIso, listarLojas, listarPromocoes, produtosDaLoja } from "@/lib/dados";
import { AutoAtualizar } from "@/components/painel/auto-atualizar";
import { PainelPromocoes } from "@/components/painel/promocoes-painel";
import { Titulo } from "@/components/painel/ui";

export const metadata = { title: "Promoções" };

export default async function PromocoesMatriz() {
  await exigirMatriz();
  const lojas = await listarLojas();
  const matriz = lojas.find((l) => l.tipo === "matriz")!;
  const [promocoes, produtos] = await Promise.all([listarPromocoes(), produtosDaLoja(matriz.id)]);
  return (
    <div className="space-y-6">
      <Titulo sub="Preço promocional por lote de unidades. Acabou o lote ou o prazo, o produto volta sozinho ao preço normal." acao={<AutoAtualizar tabelas={["promocoes"]} />}>
        Promoções
      </Titulo>
      <PainelPromocoes promocoes={promocoes} produtos={produtos.filter((p) => !p.loja_exclusiva_id)} lojas={lojas} agora={agoraIso()} />
    </div>
  );
}
