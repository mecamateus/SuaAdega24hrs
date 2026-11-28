import { exigirPainelFilial } from "@/lib/auth";
import { carregarCategorias } from "@/lib/catalogo";
import { listarCompras, listarLojas, produtosDaLoja } from "@/lib/dados";
import { CartaoCompra } from "@/components/painel/compra-cartao";
import { FormCompra } from "@/components/painel/compra";
import { Painel, Titulo } from "@/components/painel/ui";

export const metadata = { title: "Compras locais" };

export default async function ComprasFilial() {
  const { loja } = await exigirPainelFilial(await listarLojas(), "/admin/compras");
  const [produtos, categorias, compras] = await Promise.all([produtosDaLoja(loja.id), carregarCategorias(), listarCompras({ lojaId: loja.id })]);
  const simples = produtos.map((p) => ({ id: p.id, nome: p.nome, sku: p.sku, estoque: p.estoque, minimo: p.estoque_minimo }));

  return (
    <div className="space-y-6">
      <Titulo sub="Compra feita pela filial em fornecedor local. A nota fiscal é obrigatória e fica visível para a matriz.">Compras locais</Titulo>
      <div className="grid gap-6 2xl:grid-cols-[1.3fr_1fr]">
        <Painel titulo="Registrar compra">
          <FormCompra lojaId={loja.id} produtos={simples} categorias={categorias} />
        </Painel>
        <div className="space-y-3">
          <h2 className="font-display text-lg font-semibold">Compras registradas</h2>
          {compras.length === 0 && <p className="vidro-leve rounded-2xl p-4 text-sm text-suave">Nenhuma compra local ainda.</p>}
          {compras.map((c) => (
            <CartaoCompra key={c.id} c={c} />
          ))}
        </div>
      </div>
    </div>
  );
}
