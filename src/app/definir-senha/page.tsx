import { DefinirSenha } from "./form";

export const metadata = { title: "Criar senha" };

/** Destino do link do convite: o funcionário cria a própria senha */
export default function DefinirSenhaPage() {
  return (
    <main className="grid min-h-dvh place-items-center p-6">
      <div className="vidro w-full max-w-sm rounded-[2rem] p-7">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icons/logo-24h.svg" alt="" className="mx-auto h-14 w-14 rounded-2xl" />
        <h1 className="mt-4 text-center font-display text-2xl font-semibold">Bem-vindo à equipe</h1>
        <p className="mt-1 text-center text-sm text-suave">Crie a sua senha para entrar no painel</p>
        <DefinirSenha />
      </div>
    </main>
  );
}
