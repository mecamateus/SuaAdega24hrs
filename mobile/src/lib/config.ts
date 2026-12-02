/**
 * Endereços do backend. Os valores padrão apontam para a demonstração publicada; para outro ambiente,
 * defina EXPO_PUBLIC_* no .env (o Expo embute essas variáveis no app no momento do build).
 * A chave do Supabase é a PUBLICÁVEL (a mesma do site): quem protege os dados é o RLS no banco.
 */
export const SITE_URL = process.env.EXPO_PUBLIC_SITE_URL ?? "https://suaadega24hrs-web.vercel.app";
export const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? "https://ryqmowkmqokcywlwuskt.supabase.co";
export const SUPABASE_CHAVE = process.env.EXPO_PUBLIC_SUPABASE_KEY ?? "sb_publishable_0_oMGV_vVYf0Ou_gVQJdww_IBz5Cdrj";
export const TENANT_SLUG = process.env.EXPO_PUBLIC_TENANT_SLUG ?? "loja-modelo";

/** Imagens do catálogo ficam no site (caminhos relativos /produtos/...). */
export const urlImagem = (caminho: string | null | undefined) =>
  !caminho ? null : caminho.startsWith("http") ? caminho : `${SITE_URL}${caminho}`;
