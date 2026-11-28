"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { supabaseNavegador } from "@/lib/supabase/client";

export function DefinirSenha() {
  const router = useRouter();
  const [pronto, setPronto] = useState<boolean | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, iniciar] = useTransition();

  // o link do convite traz a sessão no fragmento da URL (#access_token=…)
  useEffect(() => {
    const sb = supabaseNavegador();
    const h = new URLSearchParams(window.location.hash.slice(1));
    const access_token = h.get("access_token");
    const refresh_token = h.get("refresh_token");
    (async () => {
      if (!sb) return setPronto(false);
      if (access_token && refresh_token) {
        const { error } = await sb.auth.setSession({ access_token, refresh_token });
        history.replaceState(null, "", window.location.pathname);
        if (error) return setPronto(false);
      }
      const { data } = await sb.auth.getUser();
      setPronto(!!data.user);
    })();
  }, []);

  if (pronto === null) return <p className="mt-6 text-center text-sm text-suave">Conferindo o convite…</p>;
  if (!pronto) return <p className="mt-6 rounded-lg bg-red-500/10 p-3 text-center text-sm text-red-400">Link inválido ou expirado. Peça um novo convite para a sua filial.</p>;

  return (
    <form
      className="mt-6 space-y-3"
      action={(f) =>
        iniciar(async () => {
          setErro(null);
          const senha = String(f.get("senha"));
          if (senha.length < 8) return setErro("Use pelo menos 8 caracteres.");
          if (senha !== String(f.get("confirmar"))) return setErro("As senhas não conferem.");
          const { error } = await supabaseNavegador()!.auth.updateUser({ password: senha });
          if (error) return setErro(error.message);
          router.replace("/admin");
          router.refresh();
        })
      }
    >
      <input name="senha" type="password" required autoComplete="new-password" placeholder="Nova senha (mín. 8)" className="campo" />
      <input name="confirmar" type="password" required autoComplete="new-password" placeholder="Repita a senha" className="campo" />
      {erro && <p className="text-sm text-red-400">{erro}</p>}
      <button disabled={pendente} className="w-full rounded-full bg-marca py-3 font-semibold text-black disabled:opacity-50">
        {pendente ? "Salvando…" : "Criar senha e entrar"}
      </button>
    </form>
  );
}
