import { exigirPainelFilial } from "@/lib/auth";
import { carregarVitrine } from "@/lib/catalogo";
import { CarrinhoProvider } from "@/lib/carrinho";
import { listarLojas, produtosDaLoja } from "@/lib/dados";
import { TelaPdv } from "./tela";

export const metadata = { title: "PDV" };
export const dynamic = "force-dynamic";

/**
 * /pdv            → caixa da filial, operado pela equipe (login)
 * /pdv?modo=totem → autoatendimento no tablet/totem da loja (filial escolhida no aparelho)
 */
export default async function PdvPage(props: PageProps<"/pdv">) {
  const { modo } = await props.searchParams;
  const totem = modo === "totem";
  const vitrine = await carregarVitrine();

  if (totem) {
    return (
      <CarrinhoProvider key={vitrine.loja.slug} chave={`sa24:totem:${vitrine.loja.slug}`}>
        <TelaPdv totem operador={null} adega={vitrine.loja.nome} lojaSlug={vitrine.loja.slug} produtos={vitrine.produtos} categorias={vitrine.categorias} />
      </CarrinhoProvider>
    );
  }
  const { sessao, loja } = await exigirPainelFilial(await listarLojas(), "/pdv");
  const produtos = await produtosDaLoja(loja.id);
  return (
    <CarrinhoProvider chave={`sa24:pdv:${loja.slug}`}>
      <TelaPdv totem={false} operador={sessao.nome} adega={loja.nome} lojaSlug={loja.slug} produtos={produtos} categorias={vitrine.categorias} />
    </CarrinhoProvider>
  );
}
