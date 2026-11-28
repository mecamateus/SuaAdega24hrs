import Link from "next/link";
import { Plus } from "lucide-react";
import { exigirMatriz } from "@/lib/auth";
import { carregarCategorias } from "@/lib/catalogo";
import { listarCatalogo, listarLojas, saldosPorLoja } from "@/lib/dados";
import { reais, volume } from "@/lib/formatar";
import { FormProduto } from "@/components/painel/produto-form";
import { IncluirNaRede } from "@/components/painel/incluir-rede";
import { Painel, Titulo } from "@/components/painel/ui";

export const metadata = { title: "Catálogo da rede" };

const normalizar = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export default async function CatalogoMatriz(props: PageProps<"/matriz/produtos">) {
  await exigirMatriz();
  const sp = await props.searchParams;
  const [produtos, categorias, lojas, saldos] = await Promise.all([listarCatalogo(), carregarCategorias(), listarLojas(), saldosPorLoja()]);
  const q = typeof sp.q === "string" ? sp.q : "";
  const cat = typeof sp.cat === "string" ? sp.cat : "";
  const status = typeof sp.status === "string" ? sp.status : "ativos";
  const editando = typeof sp.editar === "string" ? produtos.find((p) => p.id === sp.editar) : undefined;
  const novo = sp.novo === "1";
  const nomeCat = new Map(categorias.map((c) => [c.id, c.nome]));
  const nomeLoja = (id: string) => lojas.find((l) => l.id === id)?.nome.replace("Filial ", "") ?? "?";
  const total = (id: string) => [...(saldos.get(id)?.values() ?? [])].reduce((t, s) => t + s.q, 0);

  const lista = produtos.filter(
    (p) =>
      (!cat || p.categoria_id === cat) &&
      (status === "todos" || (status === "inativos" ? !p.ativo : p.ativo)) &&
      (!q || normalizar(`${p.nome} ${p.marca ?? ""} ${p.sku ?? ""} ${p.ean ?? ""}`).includes(normalizar(q)))
  );
  const link = (d: Record<string, string>) => {
    const u = new URLSearchParams({ ...(q && { q }), ...(cat && { cat }), ...(status !== "ativos" && { status }), ...d });
    for (const [k, v] of [...u]) if (!v) u.delete(k);
    return `/matriz/produtos${u.size ? "?" + u : ""}`;
  };

  return (
    <div className="space-y-6">
      <Titulo
        sub={`${produtos.filter((p) => p.ativo).length} produtos à venda · ${produtos.filter((p) => !p.ativo).length} fora de linha · ${produtos.filter((p) => p.loja_exclusiva_id).length} locais de filiais`}
        acao={
          <Link href={link({ novo: "1", editar: "" })} className="flex items-center gap-1.5 rounded-full bg-marca px-4 py-2 text-sm font-semibold text-black">
            <Plus className="h-4 w-4" /> Novo produto
          </Link>
        }
      >
        Catálogo da rede
      </Titulo>

      {(novo || editando) && (
        <Painel
          titulo={editando ? `Editar · ${editando.nome}` : "Novo produto"}
          acao={
            <Link href={link({ novo: "", editar: "" })} className="text-xs text-suave hover:text-white">
              fechar
            </Link>
          }
        >
          {editando?.loja_exclusiva_id && (
            <p className="mb-4 flex flex-wrap items-center gap-2 rounded-xl bg-marca/10 p-3 text-sm text-marca">
              Produto local da {nomeLoja(editando.loja_exclusiva_id)}, cadastrado numa compra com nota.
              <IncluirNaRede produtoId={editando.id} nome={editando.nome} />
            </p>
          )}
          <FormProduto key={editando?.id ?? "novo"} produto={editando} categorias={categorias} />
        </Painel>
      )}

      <form className="flex flex-wrap gap-2" action="/matriz/produtos">
        <input name="q" defaultValue={q} placeholder="Buscar por nome, marca, SKU ou código de barras…" className="campo max-w-md flex-1 text-sm" />
        <select name="cat" defaultValue={cat} className="campo w-auto text-sm">
          <option value="">Todas as categorias</option>
          {categorias.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nome}
            </option>
          ))}
        </select>
        <select name="status" defaultValue={status} className="campo w-auto text-sm">
          <option value="ativos">À venda</option>
          <option value="inativos">Fora de linha</option>
          <option value="todos">Todos</option>
        </select>
        <button className="rounded-full border border-white/10 px-4 text-sm hover:bg-white/[0.06]">Filtrar</button>
      </form>

      <Painel>
        <div className="-mx-4 overflow-x-auto sm:-mx-5">
          <table className="w-full min-w-[820px] text-sm">
            <thead className="text-left text-xs text-suave">
              <tr className="border-b border-white/[0.06]">
                <th className="px-4 py-2 font-medium sm:px-5">Produto</th>
                <th className="px-2 py-2 font-medium">Categoria</th>
                <th className="px-2 py-2 font-medium">SKU · EAN</th>
                <th className="px-2 py-2 text-right font-medium">Preço</th>
                <th className="px-2 py-2 text-right font-medium">Estoque na rede</th>
                <th className="px-4 py-2 sm:px-5" />
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.04]">
              {lista.map((p) => (
                <tr key={p.id} className={`hover:bg-white/[0.02] ${p.ativo ? "" : "opacity-50"}`}>
                  <td className="px-4 py-2 sm:px-5">
                    <div className="flex items-center gap-3">
                      <div className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-lg bg-white/[0.04]">
                        {p.imagem_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={p.imagem_url} alt="" className="h-full w-full object-contain p-0.5" />
                        ) : (
                          <span className="text-[9px] text-suave">sem foto</span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="truncate">{p.nome}</div>
                        <div className="text-xs text-suave">
                          {[p.marca, volume(p.volume_ml), p.embalagem].filter(Boolean).join(" · ")}
                          {p.loja_exclusiva_id && <span className="ml-1.5 rounded-full bg-white/10 px-1.5 text-[10px]">só {nomeLoja(p.loja_exclusiva_id)}</span>}
                          {!p.ativo && <span className="ml-1.5 rounded-full bg-red-500/15 px-1.5 text-[10px] text-red-300">fora de linha</span>}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-2 py-2 text-suave">{p.categoria_id ? nomeCat.get(p.categoria_id) : "—"}</td>
                  <td className="px-2 py-2 font-mono text-xs text-suave">
                    {p.sku ?? "—"}
                    <div>{p.ean ?? ""}</div>
                  </td>
                  <td className="px-2 py-2 text-right">{reais(p.preco)}</td>
                  <td className="px-2 py-2 text-right text-suave">{total(p.id)}</td>
                  <td className="px-4 py-2 text-right sm:px-5">
                    <Link href={link({ editar: p.id, novo: "" })} className="rounded-full border border-white/10 px-3 py-1 text-xs hover:bg-white/[0.06]">
                      Editar
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {lista.length === 0 && <p className="px-5 py-6 text-sm text-suave">Nenhum produto com esse filtro.</p>}
        </div>
      </Painel>
    </div>
  );
}
