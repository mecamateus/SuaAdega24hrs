"use client";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";


/** Atalho discreto, presente em todas as telas, para voltar à página de apresentação do projeto. */
export function VoltarApresentacao() {
  const rota = usePathname();
  // dentro do iframe da moldura de celular (app no computador) o botão fica só do lado de fora
  const [noIframe, setNoIframe] = useState(false);
  // no site: a apresentação do próprio deploy (produção ou preview da branch).
  // no app: o site correspondente (suaadega24hrs-app… → suaadega24hrs-web…), já que o app não tem essa página.
  const [destino, setDestino] = useState("/apresentacao");
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- leitura única do contexto da janela
    setNoIframe(window.self !== window.top);
    const host = window.location.host;
    if (host.includes("suaadega24hrs-app")) setDestino(`https://${host.replace("suaadega24hrs-app", "suaadega24hrs-web")}/apresentacao`);
  }, []);
  // nos painéis da matriz e da filial o menu lateral já tem a saída; o botão atrapalhava
  const painel = rota.startsWith("/admin") || rota.startsWith("/matriz") || rota.startsWith("/para-sua-adega");
  if (rota === "/apresentacao" || painel || noIframe) return null;
  return (
    <a
      href={destino}
      target="_top"
      title="Voltar para a apresentação"
      className="fixed bottom-24 left-3 z-[110] flex items-center gap-1.5 rounded-full border border-white/10 bg-stone-900/80 px-3 py-1.5 text-[11px] font-medium text-white/60 shadow-lg shadow-black/40 backdrop-blur-md transition hover:border-marca/40 hover:text-marca sm:bottom-4 print:hidden"
    >
      <span aria-hidden>←</span> Apresentação
    </a>
  );
}
