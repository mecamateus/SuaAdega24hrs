import { tokenDoPerfil } from "@/lib/apresentacao";
import { listarLojas } from "@/lib/dados";
import { modoApresentacao } from "@/lib/supabase/server";
import { erro, json, limitar, supabaseAnonimo } from "@/lib/app-movel";

/**
 * POST /api/app/sessao-demo — login de um toque por perfil (só no modo apresentação).
 * Devolve os tokens da sessão Supabase (JWT de acesso + refresh); o app guarda no armazenamento seguro
 * do aparelho (Keychain no iOS, Keystore no Android) e passa a falar com a API como aquele usuário.
 */
export async function POST(req: Request) {
  if (!modoApresentacao()) return erro("Login por perfil desativado. Use e-mail e senha.", 404);
  if (limitar(req, "sessao", 30, 10 * 60_000)) return erro("Muitas tentativas.", 429);
  const { perfil } = ((await req.json().catch(() => ({}))) ?? {}) as { perfil?: string };
  const lojas = await listarLojas();
  const valido = perfil === "matriz" || lojas.some((l) => l.tipo === "filial" && `filial:${l.slug}` === perfil);
  if (!perfil || !valido) return erro("Perfil inválido");
  try {
    const token = await tokenDoPerfil(perfil);
    const { data, error } = await supabaseAnonimo().auth.verifyOtp({ type: "magiclink", token_hash: token });
    if (error || !data.session) return erro("Não foi possível abrir a sessão", 502);
    return json({ access_token: data.session.access_token, refresh_token: data.session.refresh_token });
  } catch {
    return erro("Não foi possível abrir a sessão", 502);
  }
}
