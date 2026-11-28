import Image from "next/image";
import { COR_CATEGORIA, IconeCategoria } from "./icone-categoria";
import type { Produto } from "@/lib/tipos";
import { volume } from "@/lib/formatar";

/**
 * Foto do produto. Quando a adega ainda não tem foto, mostra um placeholder de vidro
 * com o ícone da categoria. As fotos do catálogo demo vêm do Open Food Facts (CC BY-SA).
 */
export function ImagemProduto({
  produto,
  categoriaSlug,
  className = "",
  grande = false,
}: {
  produto: Pick<Produto, "nome" | "imagem_url" | "volume_ml" | "marca">;
  categoriaSlug?: string;
  className?: string;
  grande?: boolean;
}) {
  const cor = COR_CATEGORIA[categoriaSlug ?? ""] ?? "#a8a29e";

  if (produto.imagem_url) {
    return (
      <div
        className={`relative aspect-square overflow-hidden rounded-2xl ${className}`}
        style={{ background: `radial-gradient(110% 80% at 50% 10%, rgb(255 255 255 / 0.96), rgb(245 240 235 / 0.9) 70%)` }}
      >
        <Image
          src={produto.imagem_url}
          alt={produto.nome}
          fill
          sizes={grande ? "(max-width: 768px) 100vw, 480px" : "(max-width: 640px) 50vw, 260px"}
          className={`object-contain mix-blend-multiply ${grande ? "p-10" : "p-4"}`}
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3" style={{ background: `linear-gradient(to top, ${cor}22, transparent)` }} />
      </div>
    );
  }

  return (
    <div
      role="img"
      aria-label={produto.nome}
      className={`relative flex aspect-square flex-col items-center justify-center gap-2 overflow-hidden rounded-2xl ${className}`}
      style={{ background: `radial-gradient(120% 90% at 50% 0%, ${cor}33, transparent 65%), rgb(255 255 255 / 0.03)` }}
    >
      <div
        className={`grid place-items-center rounded-full border border-white/10 bg-white/5 backdrop-blur ${grande ? "h-28 w-28" : "h-16 w-16"}`}
        style={{ color: cor, boxShadow: `0 0 40px -8px ${cor}66` }}
      >
        <IconeCategoria slug={categoriaSlug} className={grande ? "h-12 w-12" : "h-7 w-7"} strokeWidth={1.5} />
      </div>
      {produto.marca && (
        <span className={`px-2 text-center font-display font-semibold uppercase tracking-[0.14em] text-white/70 ${grande ? "text-sm" : "text-[10px]"}`}>
          {produto.marca}
        </span>
      )}
      {produto.volume_ml && <span className="absolute bottom-2 right-2.5 text-[10px] font-medium text-white/40">{volume(produto.volume_ml)}</span>}
    </div>
  );
}
