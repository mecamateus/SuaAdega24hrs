"use client";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { aceitarEntrega, concluirEntrega, definirDisponivel } from "@/app/actions/entregas";

export function ToggleDisponivel({ disponivel }: { disponivel: boolean }) {
  const [pendente, iniciar] = useTransition();
  const router = useRouter();
  return (
    <button
      disabled={pendente}
      onClick={() =>
        iniciar(async () => {
          await definirDisponivel(!disponivel);
          router.refresh();
        })
      }
      className={`rounded-full px-4 py-2 text-sm font-bold ${disponivel ? "bg-emerald-500 text-fundo" : "border border-borda"}`}
    >
      {disponivel ? "● Disponível" : "Ficar disponível"}
    </button>
  );
}

export function BotaoEntrega({ id, acao }: { id: string; acao: "aceitar" | "concluir" }) {
  const [pendente, iniciar] = useTransition();
  const router = useRouter();
  return (
    <button
      disabled={pendente}
      onClick={() =>
        iniciar(async () => {
          const r = acao === "aceitar" ? await aceitarEntrega(id) : await concluirEntrega(id);
          if (!r.ok) alert(r.erro);
          router.refresh();
        })
      }
      className="flex-1 rounded-full bg-marca py-2.5 font-bold text-fundo disabled:opacity-50"
    >
      {pendente ? "…" : acao === "aceitar" ? "Pegar entrega" : "Entreguei"}
    </button>
  );
}
