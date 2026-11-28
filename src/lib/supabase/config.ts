export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

/** Slug da adega atendida por este deploy (um deploy por cliente nesta fase). */
export const TENANT_SLUG = process.env.NEXT_PUBLIC_TENANT_SLUG ?? "loja-modelo";

export const supabaseConfigurado = () => Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
