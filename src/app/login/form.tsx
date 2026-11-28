"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { supabaseNavegador } from "@/lib/supabase/client";

const campo = "w-full rounded-xl border border-borda bg-fundo px-3 py-3 outline-none focus:border-marca";

export function FormLogin({ volta }: { volta: string }) {
  const router = useRouter();
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, iniciar] = useTransition();

  return (
    <form
      className="mt-6 space-y-3"
      action={(f) =>
        iniciar(async () => {
          setErro(null);
          const sb = supabaseNavegador();
          if (!sb) return;
          const { error } = await sb.auth.signInWithPassword({
            email: String(f.get("email")),
            password: String(f.get("senha")),
          });
          if (error) return setErro("E-mail ou senha incorretos.");
          router.replace(volta);
          router.refresh();
        })
      }
    >
      <input name="email" type="email" required placeholder="E-mail" autoComplete="email" className={campo} />
      <input name="senha" type="password" required placeholder="Senha" autoComplete="current-password" className={campo} />
      {erro && <p className="text-sm text-red-400">{erro}</p>}
      <button disabled={pendente} className="w-full rounded-full bg-marca py-3 font-bold text-fundo disabled:opacity-50">
        {pendente ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}
