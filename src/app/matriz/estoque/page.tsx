import Link from "next/link";
import { exigirMatriz } from "@/lib/auth";
import { carregarCategorias } from "@/lib/catalogo";
import { listarLojas, produtosDaLoja, saldosPorLoja } from "@/lib/dados";
import { FormMovimentacao } from "@/components/painel/estoque";
import { IncluirNaRede } from "@/components/painel/incluir-rede";
import { Painel, Titulo } from "@/components/painel/ui";

export const metadata = { title: "Estoque da rede" };

export default async function EstoqueMatriz(props: PageProps<"/matriz/estoque">) {
  await exigirMatriz();
  const sp = await props.searchParams;
  const lojas = await listarLojas();
  const matriz = lojas.find((l) => l.tipo === "matriz")!;
  const filiais = lojas.filter((l) => l.tipo === "filial" && l.ativo);
  const [produtos, saldos, categorias] = await Promise.all([produtosDaLoja(matriz.id, true), saldosPorLoja(), carregarCategorias()]);
  const cat = typeof sp.cat === "string" ? sp.cat : null;
  const lista = produtos.filter((p) => !cat || p.categoria_id === cat);
  const simples = produtos.filter((p) => !p.loja_exclusiva_id).map((p) => ({ id: p.id, nome: p.nome, sku: p.sku, estoque: p.estoque, minimo: p.estoque_minimo }));

  return (
    <div className="space-y-6">
      <Titulo sub="Centro de distribuição + saldo de cada filial">Estoque da rede</Titulo>

      <div className="grid gap-6 xl:grid-cols-[380px_1fr]">
        <Painel titulo="Entrada na matriz" className="h-fit">
          <p className="mb-3 text-xs text-suave">Compras de fornecedor entram aqui e depois seguem para as filiais pela reposição.</p>
          <FormMovimentacao lojaId={matriz.id} produtos={simples} permitirEntrada />
        </Painel>

        <Painel
          titulo="Saldo por loja"
          acao={
            <div className="scroll-x flex max-w-[60vw] gap-1 overflow-x-auto rounded-full bg-white/[0.05] p-1 text-xs">
              <Link href="/matriz/estoque" className={`whitespace-nowrap rounded-full px-3 py-1 ${!cat ? "bg-white/10" : "text-suave"}`}>Todas</Link>
              {categorias.map((c) => (
                <Link key={c.id} href={`/matriz/estoque?cat=${c.id}`} className={`whitespace-nowrap rounded-full px-3 py-1 ${cat === c.id ? "bg-white/10" : "text-suave"}`}>
                  {c.nome.split(",")[0]}
                </Link>
              ))}
            </div>
          }
        >
          <div className="-mx-4 max-h-[70vh] overflow-auto sm:-mx-5">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="sticky top-0 bg-stone-950/90 text-left text-xs text-suave backdrop-blur">
                <tr>
                  <th className="px-4 py-2 font-medium sm:px-5">Produto</th>
                  <th className="px-2 py-2 text-right font-medium text-marca">Matriz</th>
                  {filiais.map((f) => (
                    <th key={f.id} className="px-2 py-2 text-right font-medium">
                      {f.nome.replace("Filial ", "")}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.04]">
                {lista.map((p) => (
                  <tr key={p.id} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-1.5 sm:px-5">
                      <span className="mr-2 font-mono text-[11px] text-suave">{p.sku}</span>
                      {p.nome}
                      {p.loja_exclusiva_id && (
                        <span className="ml-2 inline-flex items-center gap-1.5">
                          <span className="rounded-full bg-white/10 px-1.5 text-[10px] text-white/70">só {lojas.find((l) => l.id === p.loja_exclusiva_id)?.nome.replace("Filial ", "")}</span>
                          <IncluirNaRede produtoId={p.id} nome={p.nome} compacto />
                        </span>
                      )}
                    </td>
                    <td className={`px-2 py-1.5 text-right font-semibold ${p.estoque <= p.estoque_minimo ? "text-orange-300" : "text-marca"}`}>{p.estoque}</td>
                    {filiais.map((f) => {
                      const s = saldos.get(p.id)?.get(f.id);
                      return (
                        <td key={f.id} className={`px-2 py-1.5 text-right ${!s || s.q === 0 ? "text-red-400" : s.q <= s.min ? "text-orange-300" : ""}`}>
                          {s?.q ?? 0}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Painel>
      </div>
    </div>
  );
}
