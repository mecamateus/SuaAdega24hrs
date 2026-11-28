import { SearchX } from "lucide-react";
import { GradeProdutos } from "@/components/loja/grade";
import { carregarVitrine } from "@/lib/catalogo";

export const metadata = { title: "Busca" };
export const dynamic = "force-dynamic";

const normalizar = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export default async function BuscaPage(props: PageProps<"/busca">) {
  const { q } = await props.searchParams;
  const termo = typeof q === "string" ? q.trim() : "";
  const { produtos, categorias } = await carregarVitrine();
  const nomesCat = new Map(categorias.map((c) => [c.id, c.nome]));
  const palavras = normalizar(termo).split(/\s+/).filter(Boolean);
  const achados = palavras.length
    ? produtos.filter((p) => {
        const alvo = normalizar(`${p.nome} ${p.marca ?? ""} ${p.sku ?? ""} ${p.ean ?? ""} ${p.categoria_id ? nomesCat.get(p.categoria_id) : ""}`);
        return palavras.every((w) => alvo.includes(w));
      })
    : [];

  return (
    <div className="pt-4">
      <h1 className="mb-1 font-display text-3xl font-semibold tracking-tight">Resultados para “{termo}”</h1>
      <p className="mb-6 text-sm text-white/45">{achados.length} produtos</p>
      {achados.length ? (
        <GradeProdutos produtos={achados} categorias={categorias} />
      ) : (
        <div className="vidro flex flex-col items-center gap-3 rounded-3xl p-12 text-center text-white/55">
          <SearchX className="h-8 w-8" />
          Não encontramos nada. Tente outro nome ou marca.
        </div>
      )}
    </div>
  );
}
