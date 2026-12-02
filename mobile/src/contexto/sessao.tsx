import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { api } from "@/lib/api";
import { meuPerfil } from "@/lib/dados";
import { supabase } from "@/lib/supabase";
import type { Membro } from "@/lib/tipos";

interface EstadoSessao {
  sessao: Session | null;
  membro: Membro | null;
  pronto: boolean;
  entrarComPerfil: (perfil: string) => Promise<void>;
  entrarComEmail: (email: string, senha: string) => Promise<void>;
  sair: () => Promise<void>;
}

const Ctx = createContext<EstadoSessao | null>(null);

/**
 * Autenticação da equipe com Supabase Auth (JWT). O token vai em toda chamada à API e o RLS do banco
 * decide o que cada papel vê e altera. A sessão fica no cofre seguro do aparelho.
 */
export function ProvedorSessao({ children }: { children: React.ReactNode }) {
  const [sessao, setSessao] = useState<Session | null>(null);
  const [membro, setMembro] = useState<Membro | null>(null);
  const [pronto, setPronto] = useState(false);

  const atualizarMembro = useCallback(async (s: Session | null) => {
    setSessao(s);
    setMembro(s ? await meuPerfil().catch(() => null) : null);
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      await atualizarMembro(data.session);
      setPronto(true);
    });
    const { data } = supabase.auth.onAuthStateChange((_evento, s) => {
      atualizarMembro(s);
    });
    return () => data.subscription.unsubscribe();
  }, [atualizarMembro]);

  const entrarComPerfil = useCallback(async (perfil: string) => {
    const t = await api.sessaoDemo(perfil);
    const { error } = await supabase.auth.setSession(t);
    if (error) throw new Error(error.message);
  }, []);

  const entrarComEmail = useCallback(async (email: string, senha: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: senha });
    if (error) throw new Error(error.message === "Invalid login credentials" ? "E-mail ou senha incorretos." : error.message);
  }, []);

  const sair = useCallback(async () => {
    await supabase.auth.signOut();
  }, []);

  return <Ctx.Provider value={{ sessao, membro, pronto, entrarComPerfil, entrarComEmail, sair }}>{children}</Ctx.Provider>;
}

export function useSessao() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useSessao fora do ProvedorSessao");
  return c;
}

const PAPEIS_MATRIZ = ["dono", "admin_matriz"];
export const ehMatriz = (m: Membro | null) => !!m && PAPEIS_MATRIZ.includes(m.papel);
