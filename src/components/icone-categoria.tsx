import { Beer, Candy, CupSoda, GlassWater, Martini, Package, Snowflake, Wine, Zap, type LucideIcon } from "lucide-react";

const POR_SLUG: Record<string, LucideIcon> = {
  cervejas: Beer,
  destilados: GlassWater,
  vinhos: Wine,
  "drinks-prontos": Martini,
  energeticos: Zap,
  refrigerantes: CupSoda,
  "gelo-carvao-agua": Snowflake,
  "snacks-chocolates": Candy,
};

/** Cor de destaque de cada categoria (usada no placeholder da foto e no menu) */
export const COR_CATEGORIA: Record<string, string> = {
  cervejas: "#fbbf24",
  destilados: "#fb923c",
  vinhos: "#f43f5e",
  "drinks-prontos": "#e879f9",
  energeticos: "#a3e635",
  refrigerantes: "#f87171",
  "gelo-carvao-agua": "#7dd3fc",
  "snacks-chocolates": "#d6a77a",
};

export function IconeCategoria({ slug, className = "h-5 w-5", ...props }: { slug?: string | null; className?: string; strokeWidth?: number }) {
  const Icone = (slug && POR_SLUG[slug]) || Package;
  return <Icone className={className} aria-hidden {...props} />;
}
