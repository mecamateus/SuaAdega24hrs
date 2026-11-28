import Link from "next/link";
import { exigirPainelFilial } from "@/lib/auth";
import { carregarCategorias } from "@/lib/catalogo";
import { listarLojas, movimentacoes, produtosDaLoja } from "@/lib/dados";
import { reais, volume } from "@/lib/formatar";
import { CampoMinimo, FormMovimentacao, MontarSolicitacao } from "@/components/painel/estoque";
import { Painel, Titulo, dataHora } from "@/components/painel/ui";

export const metadata = { title: "Estoque da filial" };

export default async function EstoqueFilial(props: PageProps<"/admin/estoque">) {
  const sp = await props.searchParams;
  const lojas = await listarLojas();
  const { loja } = await exigirPainelFilial(lojas, "/admin/estoque");
  const matriz = lojas.find((l) => l.tipo === "matriz");
  const [produtos, daMatriz, categorias, movs] = await Promise.all([
    produtosDaLoja(loja.id),
    matriz ? produtosDaLoja(matriz.id) : Promise.resolve([]),
    carregarCategorias(),
    movimentacoes(loja.id, 12),
  ]);
  const saldoMatriz = new Map(daMatriz.map((p) => [p.id, p.estoque]));
  const nomeCat = new Map(categorias.map((c) => [c.id, c.nome]));
  const simples = produtos.map((p) => ({ id: p.id, nome: p.nome, sku: p.sku, estoque: p.estoque, minimo: p.estoque_minimo, matriz: saldoMatriz.get(p.id) }));
  const sugeridos = produtos.filter((p) => p.estoque <= p.estoque_minimo).map((p) => ({ id: p.id, quantidade: Math.max(6, p.estoque_minimo * 2 - p.estoque) }));
  const filtro = sp.filtro === "baixo" ? "baixo" : "todos";
  const lista = filtro === "baixo" ? produtos.filter((p) => p.estoque <= p.estoque_minimo) : produtos;
  const valor = produtos.reduce((s, p) => s + p.estoque * (p.preco_promocional ?? p.preco), 0);
  const nomeProduto = new Map(produtos.map((p) => [p.id, p.nome]));

  return (
    <div className="space-y-6">
      <Titulo sub={`${produtos.reduce((s, p) => s + p.estoque, 0)} unidades · ${reais(valor)} a preço de venda`}>Estoque</Titulo>

      <div className="grid gap-6 xl:grid-cols-2">
        <Painel titulo="Solicitar reposição à matriz" className="scroll-mt-6" >
          <div id="solicitar" />
          <MontarSolicitacao lojaId={loja.id} produtos={simples} sugeridos={sugeridos} />
        </Painel>
        <div className="space-y-6">
          <Painel titulo="Perdas e ajustes" acao={<Link href="/admin/compras" className="text-xs text-marca hover:underline">comprou mercadoria? lance a compra com nota</Link>}>
            <FormMovimentacao lojaId={loja.id} produtos={simples} />
          </Painel>
          <Painel titulo="Últimas movimentações">
            {movs.length === 0 ? (
              <p className="text-sm text-suave">Sem movimentações nesta sessão.</p>
            ) : (
              <ul className="space-y-1.5 text-xs">
                {movs.map((m) => (
                  <li key={m.id} className="flex justify-between gap-3">
                    <span className="truncate text-white/80">
                      {nomeProduto.get(m.produto_id)} <span className="text-suave">· {m.tipo}{m.observacao ? ` · ${m.observacao}` : ""}</span>
                    </span>
                    <span className="shrink-0">
                      <span className={m.quantidade > 0 ? "text-emerald-400" : "text-red-300"}>{m.quantidade > 0 ? `+${m.quantidade}` : m.quantidade}</span>
                      <span className="text-suave"> · {dataHora(m.created_at)}</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Painel>
        </div>
      </div>

      <Painel
        titulo="Saldo da filial"
        acao={
          <div className="flex gap-1 rounded-full bg-white/[0.05] p-1 text-xs">
            <Link href="/admin/estoque" className={`rounded-full px-3 py-1 ${filtro === "todos" ? "bg-white/10 text-white" : "text-suave"}`}>Todos</Link>
            <Link href="/admin/estoque?filtro=baixo" className={`rounded-full px-3 py-1 ${filtro === "baixo" ? "bg-white/10 text-white" : "text-suave"}`}>Abaixo do mínimo</Link>
          </div>
        }
      >
        <div className="-mx-4 overflow-x-auto sm:-mx-5">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="text-left text-xs text-suave">
              <tr className="border-b border-white/[0.06]">
                <th className="px-4 py-2 font-medium sm:px-5">SKU</th>
                <th className="px-2 py-2 font-medium">Produto</th>
                <th className="px-2 py-2 font-medium">Categoria</th>
                <th className="px-2 py-2 text-right font-medium">Preço</th>
                <th className="px-2 py-2 text-right font-medium">Matriz</th>
                <th className="px-2 py-2 text-right font-medium">Mínimo</th>
                <th className="px-4 py-2 text-right font-medium sm:px-5">Saldo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.04]">
              {lista.map((p) => (
                <tr key={p.id} className="hover:bg-white/[0.02]">
                  <td className="px-4 py-2 font-mono text-xs text-suave sm:px-5">{p.sku}</td>
                  <td className="px-2 py-2">
                    {p.nome} <span className="text-xs text-suave">{volume(p.volume_ml)}</span>
                  </td>
                  <td className="px-2 py-2 text-suave">{p.categoria_id ? nomeCat.get(p.categoria_id) : "—"}</td>
                  <td className="px-2 py-2 text-right">{reais(p.preco_promocional ?? p.preco)}</td>
                  <td className="px-2 py-2 text-right text-suave">{saldoMatriz.get(p.id) ?? "—"}</td>
                  <td className="px-2 py-2 text-right">
                    <CampoMinimo lojaId={loja.id} produtoId={p.id} valor={p.estoque_minimo} />
                  </td>
                  <td className={`px-4 py-2 text-right font-semibold sm:px-5 ${p.estoque === 0 ? "text-red-400" : p.estoque <= p.estoque_minimo ? "text-orange-300" : ""}`}>{p.estoque}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Painel>
    </div>
  );
}
