import Link from "next/link";
import { carregarVitrine } from "@/lib/catalogo";
import { reais } from "@/lib/formatar";

export const metadata = { title: "Pedido recebido" };

export default async function PedidoPage(props: PageProps<"/pedido/[id]">) {
  const sp = await props.searchParams;
  const numero = String(sp.n ?? "");
  const total = Number(sp.t ?? 0);
  const { adega } = await carregarVitrine();
  const msg = encodeURIComponent(`Olá! Acabei de fazer o pedido #${numero} pelo site.`);

  return (
    <div className="vidro mx-auto mt-8 max-w-md rounded-[2rem] p-8 text-center">
      <div className="text-6xl">✅</div>
      <h1 className="mt-4 font-display text-3xl font-semibold tracking-tight">Pedido #{numero} recebido!</h1>
      <p className="mt-2 text-suave">
        Total de <strong className="text-texto">{reais(total)}</strong>. A loja já está separando suas bebidas.
      </p>
      {sp.demo && <p className="mt-3 text-xs text-marca">Modo demonstração: este pedido não foi gravado.</p>}
      <div className="mt-8 grid gap-3">
        {adega.whatsapp && (
          <a href={`https://wa.me/${adega.whatsapp}?text=${msg}`} className="rounded-2xl bg-emerald-400 py-3.5 font-semibold text-black">
            Falar com a loja no WhatsApp
          </a>
        )}
        <Link href="/" className="rounded-2xl border border-white/10 bg-white/[0.04] py-3.5 font-medium">
          Voltar para a loja
        </Link>
      </div>
    </div>
  );
}
