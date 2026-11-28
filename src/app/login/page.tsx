import { supabaseConfigurado } from "@/lib/supabase/config";
import { FormLogin } from "./form";

export const metadata = { title: "Entrar" };

export default async function LoginPage(props: PageProps<"/login">) {
  const sp = await props.searchParams;
  const volta = typeof sp.volta === "string" && sp.volta.startsWith("/") && !sp.volta.startsWith("//") ? sp.volta : "/admin";
  return (
    <main className="grid min-h-dvh place-items-center p-6">
      <div className="w-full max-w-sm rounded-3xl border border-borda bg-superficie p-6">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icons/logo.svg" alt="" className="mx-auto h-14 w-14 rounded-2xl" />
        <h1 className="mt-4 text-center text-xl font-bold">Acesso da equipe</h1>
        <p className="mt-1 text-center text-sm text-suave">Painel, caixa e entregadores</p>
        {sp.erro === "sem-permissao" && (
          <p className="mt-4 rounded-lg bg-red-500/10 p-2 text-center text-sm text-red-400">Seu usuário não tem acesso a esta área.</p>
        )}
        {supabaseConfigurado() ? (
          <FormLogin volta={volta} />
        ) : (
          <p className="mt-6 text-center text-sm text-marca">Modo demonstração: o login fica ativo depois de configurar o Supabase. Todas as áreas já estão abertas.</p>
        )}
      </div>
    </main>
  );
}
