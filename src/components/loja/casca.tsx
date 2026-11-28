"use client";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { ChevronDown, Home, MapPin, Menu, Search, ShoppingBag, X } from "lucide-react";
import { escolherFilial } from "@/app/actions/sessao";
import { COR_CATEGORIA, IconeCategoria } from "../icone-categoria";
import { GavetaCarrinho } from "./gaveta-carrinho";
import { useCarrinho } from "@/lib/carrinho";
import { VARIANTE } from "@/lib/supabase/config";
import { reais } from "@/lib/formatar";
import type { Adega, Categoria } from "@/lib/tipos";

export interface FilialResumo {
  slug: string;
  nome: string;
  bairro: string;
}

interface Props {
  adega: Adega;
  filial: FilialResumo;
  filiais: FilialResumo[];
  categorias: (Categoria & { total: number })[];
  demo: boolean;
  children: React.ReactNode;
}

/** Estrutura da loja: menu lateral de categorias, barra superior com busca e carrinho em gaveta. */
export function CascaLoja({ adega, filial, filiais, categorias, demo, children }: Props) {
  const [menu, setMenu] = useState(false);
  const [carrinho, setCarrinho] = useState(false);
  const rota = usePathname();

  // fecha o menu do celular ao navegar
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sincroniza com a navegação
    setMenu(false);
  }, [rota]);

  return (
    <div className="relative flex min-h-dvh">
      <div className="ambiente" aria-hidden>
        <span />
      </div>

      {/* Menu lateral — fixo no desktop */}
      <aside className="sticky top-0 hidden h-dvh w-72 shrink-0 p-4 lg:block">
        <MenuLateral adega={adega} filial={filial} filiais={filiais} categorias={categorias} rota={rota} />
      </aside>

      {/* Menu lateral — gaveta no celular */}
      {menu && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button className="anim-surgir absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setMenu(false)} aria-label="Fechar menu" />
          <div className="anim-esquerda absolute inset-y-0 left-0 w-[82%] max-w-xs p-3">
            <MenuLateral adega={adega} filial={filial} filiais={filiais} categorias={categorias} rota={rota} onFechar={() => setMenu(false)} />
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <BarraTopo onMenu={() => setMenu(true)} onCarrinho={() => setCarrinho(true)} demo={demo} />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-32 pt-2 lg:px-6">{children}</main>
        <footer className="px-6 pb-8 pt-4 text-center text-xs text-suave/70">
          Venda proibida para menores de 18 anos · Se beber, não dirija
          <span className="mt-1 block text-white/30">
            Fotos de produtos:{" "}
            <a href="https://world.openfoodfacts.org" className="underline hover:text-white/60" target="_blank" rel="noreferrer">
              Open Food Facts
            </a>{" "}
            (
            <a href="https://creativecommons.org/licenses/by-sa/3.0/deed.pt_BR" className="underline hover:text-white/60" target="_blank" rel="noreferrer">
              CC BY-SA
            </a>
            ) e Wikimedia Commons — crédito de cada foto na página do produto
          </span>
        </footer>
      </div>

      <BarraCarrinhoCelular onAbrir={() => setCarrinho(true)} />
      {carrinho && <GavetaCarrinho adega={adega} onFechar={() => setCarrinho(false)} />}
    </div>
  );
}

function SeletorFilial({ filial, filiais }: { filial: FilialResumo; filiais: FilialResumo[] }) {
  const [aberto, setAberto] = useState(false);
  return (
    <div className="mb-3">
      <button onClick={() => setAberto((a) => !a)} className="vidro-leve flex w-full items-center gap-2 rounded-2xl px-3 py-2.5 text-left">
        <MapPin className="h-4 w-4 shrink-0 text-marca" />
        <span className="min-w-0 flex-1">
          <span className="block text-[11px] text-suave">Comprando em</span>
          <span className="block truncate text-sm font-medium">{filial.nome}</span>
        </span>
        <ChevronDown className={`h-4 w-4 text-suave transition ${aberto ? "rotate-180" : ""}`} />
      </button>
      {aberto && (
        <div className="mt-1 space-y-0.5 rounded-2xl bg-white/[0.03] p-1">
          {filiais.map((f) => (
            <form key={f.slug} action={escolherFilial.bind(null, f.slug)}>
              <button className={`w-full rounded-xl px-3 py-2 text-left text-sm transition ${f.slug === filial.slug ? "bg-white/10 text-white" : "text-white/70 hover:bg-white/[0.06]"}`}>
                {f.nome}
                <span className="block text-[11px] text-suave">{f.bairro}</span>
              </button>
            </form>
          ))}
        </div>
      )}
    </div>
  );
}

function MenuLateral({
  adega,
  filial,
  filiais,
  categorias,
  rota,
  onFechar,
}: {
  adega: Adega;
  filial: FilialResumo;
  filiais: FilialResumo[];
  categorias: Props["categorias"];
  rota: string;
  onFechar?: () => void;
}) {
  const item = (ativo: boolean) =>
    `group flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm transition ${
      ativo ? "bg-white/10 text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.08)]" : "text-white/65 hover:bg-white/[0.05] hover:text-white"
    }`;

  return (
    <nav className="vidro scroll-fino flex h-full flex-col overflow-y-auto rounded-3xl p-3" aria-label="Categorias">
      <div className="flex items-center justify-between px-2 pb-4 pt-2">
        <Link href="/" className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={adega.logo_url ?? "/icons/logo-24h.svg"} alt="" className="h-10 w-10 rounded-xl" />
          <div className="leading-tight">
            <div className="font-display text-[15px] font-semibold tracking-tight">{adega.nome}</div>
            <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-emerald-300/90">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
              {adega.aberto_24h ? "Aberto 24 horas" : "Aberto agora"}
            </div>
          </div>
        </Link>
        {onFechar && (
          <button onClick={onFechar} className="grid h-9 w-9 place-items-center rounded-full text-white/60 hover:bg-white/10" aria-label="Fechar">
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <SeletorFilial filial={filial} filiais={filiais} />

      <Link href="/" className={item(rota === "/")}>
        <span className="grid h-8 w-8 place-items-center rounded-xl bg-white/5">
          <Home className="h-4 w-4" />
        </span>
        Início
      </Link>

      <div className="px-3 pb-2 pt-5 text-[11px] font-medium uppercase tracking-[0.16em] text-white/35">Bebidas e mais</div>
      <div className="space-y-0.5">
        {categorias.map((c) => {
          const ativo = rota === `/categoria/${c.slug}`;
          const cor = COR_CATEGORIA[c.slug] ?? "#a8a29e";
          return (
            <Link key={c.id} href={`/categoria/${c.slug}`} className={item(ativo)}>
              <span
                className="grid h-8 w-8 place-items-center rounded-xl transition"
                style={{ color: cor, background: ativo ? `${cor}26` : "rgb(255 255 255 / 0.05)" }}
              >
                <IconeCategoria slug={c.slug} className="h-4 w-4" />
              </span>
              <span className="flex-1 truncate">{c.nome}</span>
              <span className="text-[11px] tabular-nums text-white/30">{c.total}</span>
            </Link>
          );
        })}
      </div>

      <div className="mt-auto space-y-2 px-1 pt-6">
        {adega.whatsapp && (
          <a
            href={`https://wa.me/${adega.whatsapp}`}
            className="vidro-leve flex items-center justify-center gap-2 rounded-2xl py-2.5 text-xs text-white/70 hover:text-white"
          >
            Falar no WhatsApp
          </a>
        )}
        {VARIANTE === "web" && (
          <Link href="/login" className="block py-1 text-center text-[11px] text-white/35 hover:text-white/70">
            Área da empresa
          </Link>
        )}
      </div>
    </nav>
  );
}

function BarraTopo({ onMenu, onCarrinho, demo }: { onMenu: () => void; onCarrinho: () => void; demo: boolean }) {
  const { totalItens, subtotal } = useCarrinho();
  return (
    <header className="sticky top-0 z-40 px-3 pt-3 lg:px-6 lg:pt-4">
      <div className="vidro mx-auto flex max-w-6xl items-center gap-2 rounded-2xl bg-stone-950/55 p-2 lg:gap-3">
        <button onClick={onMenu} className="grid h-10 w-10 shrink-0 place-items-center rounded-xl hover:bg-white/10 lg:hidden" aria-label="Abrir menu">
          <Menu className="h-5 w-5" />
        </button>
        <Suspense fallback={<div className="h-10 flex-1" />}>
          <CampoBusca />
        </Suspense>
        {demo && <span className="hidden rounded-full bg-marca/10 px-3 py-1 text-[11px] font-medium text-marca md:block">Demonstração</span>}
        <button
          onClick={onCarrinho}
          className="relative flex h-10 shrink-0 items-center gap-2 rounded-xl bg-marca px-3 text-sm font-semibold text-black transition hover:bg-marca-forte active:scale-95"
          aria-label="Abrir carrinho"
        >
          <ShoppingBag className="h-[18px] w-[18px]" />
          <span className="hidden sm:inline">{totalItens > 0 ? reais(subtotal) : "Carrinho"}</span>
          {totalItens > 0 && (
            <span className="absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-white px-1 text-[11px] font-bold text-black">
              {totalItens}
            </span>
          )}
        </button>
      </div>
    </header>
  );
}

function CampoBusca() {
  const router = useRouter();
  const sp = useSearchParams();
  const rota = usePathname();
  const [q, setQ] = useState(rota === "/busca" ? (sp.get("q") ?? "") : "");

  return (
    <form
      role="search"
      className="relative flex-1"
      onSubmit={(e) => {
        e.preventDefault();
        router.push(q.trim() ? `/busca?q=${encodeURIComponent(q.trim())}` : "/");
      }}
    >
      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
      <input
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          // apagou a busca (ou tocou no X do campo) estando nos resultados: volta para a vitrine
          if (!e.target.value.trim() && rota === "/busca") router.replace("/");
        }}
        type="search"
        placeholder="Buscar cerveja, gelo, chocolate…"
        className="h-10 w-full rounded-xl border border-transparent bg-white/[0.06] pl-10 pr-3 text-sm outline-none transition placeholder:text-white/35 focus:border-marca/50 focus:bg-white/[0.08]"
      />
    </form>
  );
}

function BarraCarrinhoCelular({ onAbrir }: { onAbrir: () => void }) {
  const { totalItens, subtotal } = useCarrinho();
  const rota = usePathname();
  if (totalItens === 0 || rota === "/carrinho") return null;
  return (
    <div className="safe-bottom fixed inset-x-0 bottom-0 z-30 p-3 sm:hidden">
      <button onClick={onAbrir} className="flex w-full items-center justify-between rounded-2xl bg-marca px-5 py-3.5 font-semibold text-black shadow-xl shadow-amber-900/30">
        <span className="flex items-center gap-2">
          <ShoppingBag className="h-5 w-5" /> Ver carrinho · {totalItens}
        </span>
        <span>{reais(subtotal)}</span>
      </button>
    </div>
  );
}
