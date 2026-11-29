import { entrarDemo } from "@/app/actions/sessao";

/**
 * Atalho da apresentação: um link simples (como "Abrir a loja") que entra como uma filial
 * e abre direto a tela de venda do caixa. Ex.: /caixa ou /caixa?filial=pampulha
 */
export async function GET(request: Request) {
  const filial = new URL(request.url).searchParams.get("filial") ?? "savassi";
  // entrarDemo valida o perfil, abre a sessão e redireciona para /pdv
  await entrarDemo(`filial:${filial}`, "/pdv");
}
