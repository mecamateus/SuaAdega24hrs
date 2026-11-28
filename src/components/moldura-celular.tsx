"use client";
import QRCode from "qrcode";
import { useEffect, useState } from "react";

/**
 * Variante "app": no computador, mostra o app dentro de uma moldura de celular
 * (iframe com a mesma URL) + QR code para abrir no celular de verdade.
 * No celular, ou dentro do próprio iframe, não faz nada.
 * A classe `moldura` no <html> é aplicada antes da pintura pelo script em layout.tsx.
 */
export function MolduraCelular({ nome }: { nome: string }) {
  const [url, setUrl] = useState<string | null>(null);
  const [qr, setQr] = useState<string>("");

  useEffect(() => {
    if (!document.documentElement.classList.contains("moldura")) return;
    const u = new URL(window.location.href);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- decisão única no cliente
    setUrl(u.toString());
    u.search = "";
    u.pathname = "/";
    QRCode.toString(u.toString(), { type: "svg", margin: 1, color: { dark: "#0c0a09", light: "#ffffff" } }).then(setQr);
  }, []);

  if (!url) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center gap-16 overflow-auto bg-[radial-gradient(ellipse_at_top,#3b2a0a,#0c0a09_60%)] p-6">
      <div className="hidden max-w-sm lg:block">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icons/logo-24h.svg" alt="" className="h-16 w-16 rounded-2xl" />
        <h1 className="mt-6 text-4xl font-black leading-tight">
          {nome}
          <span className="block text-marca">no seu celular.</span>
        </h1>
        <p className="mt-4 text-suave">
          Peça bebida gelada a qualquer hora. Instale direto pelo navegador, sem loja de aplicativos.
        </p>
        {qr && (
          <div className="mt-8 flex items-center gap-4">
            <div className="h-32 w-32 overflow-hidden rounded-2xl bg-white p-1.5" dangerouslySetInnerHTML={{ __html: qr }} />
            <p className="text-sm text-suave">
              Aponte a câmera
              <br />
              para abrir no celular
            </p>
          </div>
        )}
      </div>

      <div
        className="relative shrink-0 rounded-[3.2rem] border-[10px] border-stone-800 bg-black shadow-2xl shadow-black/60 ring-1 ring-stone-600"
        style={{ width: 410, height: "min(864px, calc(100dvh - 48px))" }}
      >
        <div className="absolute left-1/2 top-2 z-10 h-6 w-28 -translate-x-1/2 rounded-full bg-black" />
        <iframe src={url} title={nome} className="h-full w-full rounded-[2.5rem] bg-fundo" />
      </div>
    </div>
  );
}
