import { Building2, Store } from "lucide-react";
import { entrarDemo } from "@/app/actions/sessao";
import { listarLojas } from "@/lib/dados";
import { supabaseConfigurado } from "@/lib/supabase/config";
import { modoApresentacao } from "@/lib/supabase/server";
import { FormLogin } from "./form";

export const metadata = { title: "Entrar" };
export const dynamic = "force-dynamic";

export default async function LoginPage(props: PageProps<"/login">) {
  const sp = await props.searchParams;
  const volta = typeof sp.volta === "string" && sp.volta.startsWith("/") && !sp.volta.startsWith("//") ? sp.volta : "";
  const porPerfil = !supabaseConfigurado() || modoApresentacao();
  const filiais = porPerfil ? (await listarLojas()).filter((l) => l.tipo === "filial" && l.ativo) : [];

  return (
    <main className="grid min-h-dvh place-items-center p-6">
      <div className="vidro w-full max-w-md rounded-[2rem] p-7">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icons/logo-24h.svg" alt="" className="mx-auto h-14 w-14 rounded-2xl" />
        <h1 className="mt-4 text-center font-display text-2xl font-semibold">Acesso da empresa</h1>
        <p className="mt-1 text-center text-sm text-suave">Painel da filial, painel da matriz e caixa</p>
        {sp.erro === "apresentacao" && <p className="mt-4 rounded-lg bg-red-500/10 p-2 text-center text-sm text-red-400">Não foi possível abrir a sessão de apresentação.</p>}
        {sp.erro === "sem-permissao" && (
          <p className="mt-4 rounded-lg bg-red-500/10 p-2 text-center text-sm text-red-400">Seu usuário não tem acesso a esta área.</p>
        )}
        {!porPerfil ? (
          <FormLogin volta={volta || "/admin"} />
        ) : (
          <div className="mt-6 space-y-3">
            <p className="text-center text-xs text-marca">Apresentação: escolha o perfil para entrar.</p>
            <form action={entrarDemo.bind(null, "matriz", volta)}>
              <button className="flex w-full items-center gap-3 rounded-2xl border border-marca/40 bg-marca/10 p-4 text-left transition hover:bg-marca/20">
                <Building2 className="h-6 w-6 text-marca" />
                <span>
                  <span className="block font-semibold">Admin da matriz</span>
                  <span className="block text-xs text-suave">Vê todas as filiais, cadastra filiais e envia reposição</span>
                </span>
              </button>
            </form>
            <div className="pt-2 text-xs font-medium uppercase tracking-wider text-suave">Admin de filial</div>
            {filiais.map((f) => (
              <form key={f.id} action={entrarDemo.bind(null, `filial:${f.slug}`, volta)}>
                <button className="flex w-full items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-3.5 text-left transition hover:bg-white/[0.07]">
                  <Store className="h-5 w-5 text-white/70" />
                  <span>
                    <span className="block text-sm font-semibold">{f.nome}</span>
                    <span className="block text-xs text-suave">Pedidos, estoque e reposição desta filial</span>
                  </span>
                </button>
              </form>
            ))}
            {supabaseConfigurado() && (
              <details className="pt-3">
                <summary className="cursor-pointer text-center text-xs text-suave hover:text-white">Entrar com e-mail e senha (funcionário convidado)</summary>
                <FormLogin volta={volta || "/admin"} />
              </details>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
