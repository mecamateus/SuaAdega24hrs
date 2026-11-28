import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * - Variante "app" (aplicativo do cliente): é só a loja online. Áreas da empresa não existem nela.
 * - Renova a sessão do Supabase nas áreas da equipe. Em modo demo (sem env), não faz nada.
 */
export async function proxy(request: NextRequest) {
  if (process.env.NEXT_PUBLIC_VARIANTE === "app") {
    if (request.nextUrl.pathname.startsWith("/api/")) return new NextResponse("não disponível no aplicativo", { status: 404 });
    return NextResponse.redirect(new URL("/", request.url));
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return NextResponse.next();

  let response = NextResponse.next({ request });
  const sb = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (lista) => {
        lista.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        lista.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  await sb.auth.getUser();
  return response;
}

export const config = {
  matcher: ["/admin/:path*", "/matriz/:path*", "/api/notas/:path*", "/pdv/:path*", "/entregador/:path*", "/login", "/definir-senha"],
};
