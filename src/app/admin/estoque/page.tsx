import { carregarVitrine } from "@/lib/catalogo";
import { reais, volume } from "@/lib/formatar";
import { FormMovimentacao } from "./form";

export const metadata = { title: "Estoque" };

export default async function EstoquePage() {
  const { produtos, categorias } = await carregarVitrine();
  const nomeCat = new Map(categorias.map((c) => [c.id, `${c.icone ?? ""} ${c.nome}`]));

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Estoque</h1>
      <FormMovimentacao produtos={produtos.map((p) => ({ id: p.id, nome: p.nome }))} />
      <div className="overflow-x-auto rounded-2xl border border-borda">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="bg-superficie text-left text-xs text-suave">
            <tr>
              <th className="px-4 py-3">SKU</th>
              <th className="px-4 py-3">Produto</th>
              <th className="px-4 py-3">Categoria</th>
              <th className="px-4 py-3 text-right">Preço</th>
              <th className="px-4 py-3 text-right">Saldo</th>
              <th className="px-4 py-3 text-right">Mínimo</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-borda">
            {produtos.map((p) => (
              <tr key={p.id}>
                <td className="px-4 py-2.5 font-mono text-xs text-suave">{p.sku}</td>
                <td className="px-4 py-2.5">
                  {p.nome} <span className="text-xs text-suave">{volume(p.volume_ml)}</span>
                </td>
                <td className="px-4 py-2.5 text-suave">{p.categoria_id ? nomeCat.get(p.categoria_id) : "—"}</td>
                <td className="px-4 py-2.5 text-right">{reais(p.preco_promocional ?? p.preco)}</td>
                <td className={`px-4 py-2.5 text-right font-bold ${p.estoque === 0 ? "text-red-400" : p.estoque <= p.estoque_minimo ? "text-orange-400" : ""}`}>
                  {p.estoque}
                </td>
                <td className="px-4 py-2.5 text-right text-suave">{p.estoque_minimo}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
