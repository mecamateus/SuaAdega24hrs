import { CascaLoja } from "@/components/loja/casca";
import { VerificacaoIdade } from "@/components/verificacao-idade";
import { CarrinhoProvider } from "@/lib/carrinho";
import { carregarVitrine, filialAtual } from "@/lib/catalogo";

export default async function LojaLayout({ children }: LayoutProps<"/">) {
  const [{ adega, categorias, produtos, demo }, { loja, filiais }] = await Promise.all([carregarVitrine(), filialAtual()]);
  const resumo = (l: typeof loja) => ({ slug: l.slug, nome: l.nome, bairro: l.endereco.bairro ?? "" });
  const comTotal = categorias.map((c) => ({ ...c, total: produtos.filter((p) => p.categoria_id === c.id).length }));
  return (
    <CarrinhoProvider key={loja.slug} chave={`sa24:carrinho:${loja.slug}`}>
      <CascaLoja adega={adega} filial={resumo(loja)} filiais={filiais.map(resumo)} categorias={comTotal} demo={demo}>
        {children}
      </CascaLoja>
      <VerificacaoIdade />
    </CarrinhoProvider>
  );
}
