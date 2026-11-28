import { exigirEquipe } from "@/lib/auth";
import { carregarVitrine } from "@/lib/catalogo";
import { CarrinhoProvider } from "@/lib/carrinho";
import { TelaPdv } from "./tela";

export const metadata = { title: "PDV" };
export const dynamic = "force-dynamic";

/**
 * /pdv          → caixa operado pela equipe (exige login de vendedor/gerente/dono)
 * /pdv?modo=totem → autoatendimento do cliente no tablet/totem da loja
 */
export default async function PdvPage(props: PageProps<"/pdv">) {
  const { modo } = await props.searchParams;
  const totem = modo === "totem";
  const sessao = totem ? null : await exigirEquipe(["dono", "gerente", "vendedor"], "/pdv");
  const { produtos, categorias, adega } = await carregarVitrine();

  return (
    <CarrinhoProvider chave={totem ? "sa24:totem" : "sa24:pdv"}>
      <TelaPdv totem={totem} operador={sessao?.nome ?? null} adega={adega.nome} produtos={produtos} categorias={categorias} />
    </CarrinhoProvider>
  );
}
