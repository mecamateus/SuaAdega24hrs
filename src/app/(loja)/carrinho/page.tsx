import { carregarVitrine } from "@/lib/catalogo";
import { Checkout } from "./checkout";

export const metadata = { title: "Carrinho" };
export const dynamic = "force-dynamic";

export default async function CarrinhoPage() {
  const { adega, loja } = await carregarVitrine();
  return <Checkout taxaEntrega={adega.taxa_entrega} pedidoMinimo={adega.pedido_minimo} loja={loja.nome} />;
}
