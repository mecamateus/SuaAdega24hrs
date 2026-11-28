import { CascaLoja } from "@/components/loja/casca";
import { VerificacaoIdade } from "@/components/verificacao-idade";
import { CarrinhoProvider } from "@/lib/carrinho";
import { carregarVitrine } from "@/lib/catalogo";

export default async function LojaLayout({ children }: LayoutProps<"/">) {
  const { adega, categorias, produtos, demo } = await carregarVitrine();
  const comTotal = categorias.map((c) => ({ ...c, total: produtos.filter((p) => p.categoria_id === c.id).length }));
  return (
    <CarrinhoProvider>
      <CascaLoja adega={adega} categorias={comTotal} demo={demo}>
        {children}
      </CascaLoja>
      <VerificacaoIdade />
    </CarrinhoProvider>
  );
}
