"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { supabaseNavegador } from "@/lib/supabase/client";

/** Mantém a tela atualizada: Supabase Realtime quando há banco; senão, recarrega a cada 8s (demonstração). */
export function AutoAtualizar({ tabelas = ["pedidos"] }: { tabelas?: string[] }) {
  const router = useRouter();
  useEffect(() => {
    const sb = supabaseNavegador();
    if (!sb) {
      const t = setInterval(() => router.refresh(), 8000);
      return () => clearInterval(t);
    }
    const canal = sb.channel("painel-" + tabelas.join("-"));
    for (const t of tabelas) canal.on("postgres_changes", { event: "*", schema: "public", table: t }, () => router.refresh());
    canal.subscribe();
    return () => {
      sb.removeChannel(canal);
    };
  }, [router, tabelas]);
  return (
    <span className="flex items-center gap-1.5 text-xs text-emerald-400">
      <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" /> ao vivo
    </span>
  );
}
