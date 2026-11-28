import Link from "next/link";
import { BarraCarrinho, BotaoCarrinho } from "@/components/botao-carrinho";
import { VerificacaoIdade } from "@/components/verificacao-idade";
import { CarrinhoProvider } from "@/lib/carrinho";
import { carregarVitrine } from "@/lib/catalogo";

export default async function LojaLayout({ children }: LayoutProps<"/">) {
  const { adega, demo } = await carregarVitrine();
  return (
    <CarrinhoProvider>
      {demo && (
        <div className="bg-marca/15 px-4 py-1.5 text-center text-xs text-marca">
          Modo demonstração: catálogo de exemplo, nenhum pedido é cobrado.
        </div>
      )}
      <header className="sticky top-0 z-30 border-b border-borda bg-fundo/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <Link href="/" className="flex items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={adega.logo_url ?? "/icons/logo.svg"} alt="" className="h-9 w-9 rounded-xl" />
            <div className="leading-tight">
              <div className="font-bold">{adega.nome}</div>
              <div className="flex items-center gap-1 text-xs text-emerald-400">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                {adega.aberto_24h ? "Aberto 24 horas" : "Aberto agora"}
              </div>
            </div>
          </Link>
          <BotaoCarrinho />
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-28 pt-4">{children}</main>
      <footer className="border-t border-borda px-4 py-6 text-center text-xs text-suave">
        <p>Venda proibida para menores de 18 anos. Se beber, não dirija.</p>
        <p className="mt-1">
          {adega.nome} ·{" "}
          {adega.whatsapp && (
            <a className="underline" href={`https://wa.me/${adega.whatsapp}`}>
              WhatsApp
            </a>
          )}
        </p>
      </footer>
      <BarraCarrinho />
      <VerificacaoIdade />
    </CarrinhoProvider>
  );
}
