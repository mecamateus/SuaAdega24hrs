export const SUPABASE_URL = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").trim();
// aceita o nome antigo (anon) e o novo (publishable) — a integração Supabase↔Vercel pode criar qualquer um
// (sem espaços nem quebras de linha: chave colada com quebra no painel invalida o cabeçalho HTTP)
export const SUPABASE_ANON_KEY = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "").replace(/\s+/g, "");

/** Slug da adega atendida por este deploy (um deploy por cliente nesta fase). */
export const TENANT_SLUG = process.env.NEXT_PUBLIC_TENANT_SLUG ?? "loja-modelo";

export const supabaseConfigurado = () => Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

/**
 * Variante do deploy:
 *  - "web": site responsivo (loja + painel), link para apresentar no computador
 *  - "app": experiência de aplicativo; no computador abre dentro de uma moldura de celular
 */
export const VARIANTE: "web" | "app" = process.env.NEXT_PUBLIC_VARIANTE === "app" ? "app" : "web";
