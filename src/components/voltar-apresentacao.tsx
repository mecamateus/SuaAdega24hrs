"use client";
import { usePathname } from "next/navigation";

const URL_APRESENTACAO = "https://suaadega24hrs-web.vercel.app/apresentacao";

/** Atalho discreto, presente em todas as telas, para voltar à página de apresentação do projeto. */
export function VoltarApresentacao() {
  const rota = usePathname();
  if (rota === "/apresentacao") return null;
  return (
    <a
      href={URL_APRESENTACAO}
      title="Voltar para a apresentação"
      className="fixed bottom-24 left-3 z-40 flex items-center gap-1.5 rounded-full border border-white/10 bg-stone-900/80 px-3 py-1.5 text-[11px] font-medium text-white/60 shadow-lg shadow-black/40 backdrop-blur-md transition hover:border-marca/40 hover:text-marca sm:bottom-4 print:hidden"
    >
      <span aria-hidden>←</span> Apresentação
    </a>
  );
}
