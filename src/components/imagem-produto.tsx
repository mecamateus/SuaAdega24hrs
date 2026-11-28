import Image from "next/image";
import type { Produto } from "@/lib/tipos";
import { volume } from "@/lib/formatar";

const CORES: Record<string, string> = {
  cervejas: "from-amber-500/30 to-amber-900/10",
  destilados: "from-orange-700/30 to-stone-900/10",
  vinhos: "from-rose-800/40 to-stone-900/10",
  "drinks-prontos": "from-fuchsia-600/30 to-stone-900/10",
  energeticos: "from-lime-500/25 to-stone-900/10",
  "sem-alcool": "from-red-600/25 to-stone-900/10",
  "gelo-e-carvao": "from-sky-400/25 to-stone-900/10",
};

/**
 * Foto do produto. Enquanto a adega não sobe a foto real (Supabase Storage),
 * mostra um placeholder com o ícone da categoria — nunca uma imagem de marca baixada da internet.
 */
export function ImagemProduto({
  produto,
  categoriaSlug,
  icone,
  className = "",
}: {
  produto: Pick<Produto, "nome" | "imagem_url" | "volume_ml" | "marca">;
  categoriaSlug?: string;
  icone?: string | null;
  className?: string;
}) {
  if (produto.imagem_url) {
    return (
      <div className={`relative aspect-square overflow-hidden rounded-xl bg-white ${className}`}>
        <Image src={produto.imagem_url} alt={produto.nome} fill sizes="(max-width: 640px) 50vw, 240px" className="object-contain p-2" />
      </div>
    );
  }
  return (
    <div
      className={`relative aspect-square overflow-hidden rounded-xl bg-gradient-to-br ${CORES[categoriaSlug ?? ""] ?? "from-stone-700/30 to-stone-900/10"} flex flex-col items-center justify-center gap-1 ${className}`}
      aria-label={produto.nome}
      role="img"
    >
      <span className="text-5xl drop-shadow">{icone ?? "🍾"}</span>
      {produto.marca && <span className="px-2 text-center text-xs font-semibold uppercase tracking-wide text-texto/80">{produto.marca}</span>}
      {produto.volume_ml && <span className="text-[11px] text-suave">{volume(produto.volume_ml)}</span>}
    </div>
  );
}
