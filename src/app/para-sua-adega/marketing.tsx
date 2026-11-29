"use client";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowRight, BadgePercent, BarChart3, Bell, Building2, Check, ChevronDown, Clock, FileCheck2, Lock, MessageCircle, Monitor,
  PackageCheck, QrCode, Receipt, ShieldCheck, Smartphone, Store, Tablet, Truck, Zap,
} from "lucide-react";


/** Marca o elemento com data-visivel quando entra na tela (animações de entrada). */
function useRevelar() {
  useEffect(() => {
    const els = document.querySelectorAll<HTMLElement>("[data-revelar]");
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => e.isIntersecting && (e.target.setAttribute("data-visivel", ""), io.unobserve(e.target))),
      { threshold: 0.15 },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
}

/** Qual passo de uma seção "presa" está no meio da tela. */
function usePassoAtivo(qtd: number) {
  const refs = useRef<(HTMLDivElement | null)[]>([]);
  const [ativo, setAtivo] = useState(0);
  useEffect(() => {
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => e.isIntersecting && setAtivo(Number((e.target as HTMLElement).dataset.passo))),
      { rootMargin: "-45% 0px -45% 0px" },
    );
    refs.current.slice(0, qtd).forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, [qtd]);
  return { refs, ativo };
}

function Contador({ ate, sufixo = "", prefixo = "" }: { ate: number; sufixo?: string; prefixo?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [v, setV] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const passo = (t: number) => {
        const k = Math.min(1, (t - t0) / 1400);
        setV(Math.round(ate * (1 - Math.pow(1 - k, 3))));
        if (k < 1) requestAnimationFrame(passo);
      };
      requestAnimationFrame(passo);
    });
    io.observe(el);
    return () => io.disconnect();
  }, [ate]);
  return (
    <span ref={ref}>
      {prefixo}
      {v}
      {sufixo}
    </span>
  );
}

/** Abertura: relógio corre de 00:00 a 24:00 e a cortina sobe revelando a página. */
function Abertura() {
  const [h, setH] = useState(0);
  const [saiu, setSaiu] = useState(false);
  useEffect(() => {
    const t0 = performance.now();
    let id = 0;
    const passo = (t: number) => {
      const k = Math.min(1, (t - t0) / 1300);
      setH(Math.round(1440 * (1 - Math.pow(1 - k, 2.2))));
      if (k < 1) id = requestAnimationFrame(passo);
      else setTimeout(() => setSaiu(true), 250);
    };
    id = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(id);
  }, []);
  const hh = String(Math.floor(h / 60)).padStart(2, "0");
  const mm = String(h % 60).padStart(2, "0");
  return (
    <div className={`abertura fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#050404] ${saiu ? "abertura-sai" : ""}`} aria-hidden>
      <div className="font-mono text-[18vw] font-bold leading-none tracking-tighter text-marca tabular-nums sm:text-[11rem]">
        {hh}:{mm}
      </div>
      <div className="mt-4 text-xs uppercase tracking-[0.5em] text-suave">aberto o dia inteiro</div>
    </div>
  );
}

/** Luz que segue o mouse (só no computador). */
function Holofote() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const mover = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || !ref.current) return;
      ref.current.style.setProperty("--x", `${e.clientX}px`);
      ref.current.style.setProperty("--y", `${e.clientY}px`);
      ref.current.style.opacity = "1";
    };
    window.addEventListener("pointermove", mover);
    return () => window.removeEventListener("pointermove", mover);
  }, []);
  return <div ref={ref} className="holofote pointer-events-none fixed inset-0 z-[1] opacity-0 transition-opacity duration-700" aria-hidden />;
}

/** Moldura de celular com barra de status: a tela fica abaixo do recorte, sem sobrepor o conteúdo. */
function Aparelho({ children }: { children: ReactNode }) {
  return (
    <div className="w-[300px] rounded-[2.9rem] bg-gradient-to-b from-stone-700 to-stone-900 p-[3px] shadow-2xl shadow-black/70">
      <div className="overflow-hidden rounded-[2.75rem] bg-black p-[9px]">
        <div className="relative overflow-hidden rounded-[2.2rem] bg-[#0a0908]">
          <div className="relative z-10 flex h-8 items-center justify-between px-6 text-[10px] font-semibold text-white/80">
            <span>02:14</span>
            <span className="absolute left-1/2 top-1.5 h-5 w-20 -translate-x-1/2 rounded-full bg-black" />
            <span>5G ▮</span>
          </div>
          <div className="relative aspect-[390/844]">{children}</div>
        </div>
      </div>
    </div>
  );
}

/** Telas do sistema logo abaixo do título: começam inclinadas e "deitam" na tela conforme a rolagem. */
function TelasHeroi({ reduzido }: { reduzido: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (reduzido) return;
    let id = 0;
    const atualizar = () => {
      const el = ref.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      // 0 quando o topo das telas está no pé da tela, 1 quando chega a 15% do topo
      const k = Math.min(1, Math.max(0, (window.innerHeight - r.top) / (window.innerHeight * 0.85)));
      const e = 1 - Math.pow(1 - k, 3);
      el.style.transform = `rotateX(${(1 - e) * 32}deg) scale(${0.86 + 0.14 * e}) translateY(${(1 - e) * 40}px)`;
      el.style.opacity = String(0.35 + 0.65 * e);
    };
    const rolar = () => {
      cancelAnimationFrame(id);
      id = requestAnimationFrame(atualizar);
    };
    atualizar();
    window.addEventListener("scroll", rolar, { passive: true });
    window.addEventListener("resize", rolar);
    return () => {
      window.removeEventListener("scroll", rolar);
      window.removeEventListener("resize", rolar);
    };
  }, [reduzido]);

  return (
    <div className="relative z-10 mx-auto max-w-6xl px-6 [perspective:1800px]">
      <div ref={ref} className="relative origin-top will-change-transform" style={{ transformStyle: "preserve-3d" }}>
        <div className="absolute -inset-x-10 -top-10 bottom-10 rounded-[3rem] bg-gradient-to-b from-marca/25 via-orange-600/10 to-transparent blur-3xl" />
        <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#0d0b0a] shadow-[0_40px_120px_-20px_rgba(0,0,0,0.9)]">
          <div className="flex items-center gap-1.5 border-b border-white/10 px-4 py-3">
            <span className="h-3 w-3 rounded-full bg-red-500/70" />
            <span className="h-3 w-3 rounded-full bg-yellow-500/70" />
            <span className="h-3 w-3 rounded-full bg-green-500/70" />
            <span className="ml-3 rounded-md bg-white/5 px-3 py-0.5 text-xs text-suave">app.suaadega24hrs.com.br/matriz</span>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/marketing/matriz.webp" alt="Painel da matriz com a visão da rede" className="block w-full" />
        </div>
        <div className="absolute -bottom-10 -right-2 hidden w-[23%] rounded-[2rem] border-[7px] border-stone-800 bg-black shadow-2xl shadow-black/80 sm:block lg:-right-10">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/marketing/loja-celular.webp" alt="Loja online no celular" className="block w-full rounded-[1.5rem]" />
        </div>
      </div>
    </div>
  );
}

/** Loja online no computador: as abas trocam sozinhas mostrando as categorias; dá para clicar. */
function VitrineLoja() {
  const [ativo, setAtivo] = useState(0);
  const [pausado, setPausado] = useState(false);
  useEffect(() => {
    if (pausado) return;
    const id = setInterval(() => setAtivo((a) => (a + 1) % VITRINE.length), 2600);
    return () => clearInterval(id);
  }, [pausado]);
  return (
    <div onMouseEnter={() => setPausado(true)} onMouseLeave={() => setPausado(false)}>
      <div className="mb-4 flex flex-wrap gap-2">
        {VITRINE.map((v, i) => (
          <button
            key={v.rotulo}
            type="button"
            onClick={() => setAtivo(i)}
            className={`relative overflow-hidden rounded-full px-4 py-2 text-sm transition ${i === ativo ? "bg-marca font-semibold text-black" : "border border-white/10 text-white/70 hover:text-white"}`}
          >
            {v.rotulo}
            {i === ativo && !pausado && <span key={ativo} className="aba-progresso absolute bottom-0 left-0 h-0.5 bg-black/40" />}
          </button>
        ))}
      </div>
      <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#0d0b0a] shadow-[0_40px_120px_-30px_rgba(0,0,0,0.9)]">
        <div className="flex items-center gap-1.5 border-b border-white/10 px-4 py-3">
          <span className="h-3 w-3 rounded-full bg-red-500/70" />
          <span className="h-3 w-3 rounded-full bg-yellow-500/70" />
          <span className="h-3 w-3 rounded-full bg-green-500/70" />
          <span className="ml-3 rounded-md bg-white/5 px-3 py-0.5 text-xs text-suave">suaadega.com.br/{VITRINE[ativo].rotulo === "Início" ? "" : VITRINE[ativo].rotulo.toLowerCase().replace(/ /g, "-")}</span>
        </div>
        <div className="relative aspect-[1440/900]">
          {VITRINE.map((v, i) => (
            <Celular key={v.img} src={v.img} alt={`Loja online: ${v.rotulo}`} ativo={i === ativo} />
          ))}
        </div>
      </div>
    </div>
  );
}

function Celular({ src, alt, ativo }: { src: string; alt: string; ativo: boolean }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      className={`absolute inset-0 h-full w-full object-cover object-top transition-all duration-700 ${ativo ? "scale-100 opacity-100" : "scale-[1.04] opacity-0"}`}
    />
  );
}

const PASSOS_CLIENTE = [
  {
    img: "/marketing/loja-celular.webp",
    icone: <Store />,
    titulo: "Cada filial com a sua loja online",
    texto: "O cliente escolhe a filial mais perto e vê só o que tem no estoque dela: cerveja gelada ou natural, gelo, carvão, destilados e ofertas do dia.",
  },
  {
    img: "/marketing/pix-celular.webp",
    icone: <QrCode />,
    titulo: "Pix com QR Code na hora",
    texto: "Pagamento por Pix, cartão ou NuPay sem ninguém atender. O Pix tem prazo, e o pedido não pago devolve o estoque sozinho.",
  },
  {
    img: "/marketing/pago-celular.webp",
    icone: <MessageCircle />,
    titulo: "Pedido pago cai no WhatsApp da loja",
    texto: "Com um toque, o cliente envia o pedido pronto para o WhatsApp da filial: itens, total e o status “em preparação”. Nada de pedido perdido em conversa.",
  },
];

const PASSOS_GESTAO = [
  { img: "/marketing/matriz.webp", titulo: "A rede inteira numa tela", texto: "Faturamento do dia, pedidos em andamento, reposições pendentes e alertas de todas as filiais, atualizados ao vivo." },
  { img: "/marketing/relatorios.webp", titulo: "Saiba o que realmente vende", texto: "Vendas por dia, os 10 produtos campeões, formas de pagamento, horário de pico e o ranking das filiais. Exporta para planilha." },
  { img: "/marketing/reposicao.webp", titulo: "Reposição sem mensagem perdida", texto: "A filial pede, a matriz aprova e envia (total ou parcial), e o estoque das duas pontas se ajusta no recebimento." },
  { img: "/marketing/compras.webp", titulo: "Compra local só entra com nota", texto: "Faltou produto e a filial comprou no atacado? Só dá entrada com a foto da nota fiscal, e a matriz vê tudo." },
  { img: "/marketing/estoque.webp", titulo: "Estoque que não erra", texto: "Site, app, balcão e totem vendem do mesmo estoque. Duas vendas do último item ao mesmo tempo? Só uma passa." },
];

const VITRINE = [
  { rotulo: "Início", img: "/marketing/site-home.webp" },
  { rotulo: "Cervejas", img: "/marketing/site-cervejas.webp" },
  { rotulo: "Destilados", img: "/marketing/site-destilados.webp" },
  { rotulo: "Vinhos", img: "/marketing/site-vinhos.webp" },
  { rotulo: "Energéticos", img: "/marketing/site-energeticos.webp" },
  { rotulo: "Gelo e carvão", img: "/marketing/site-gelo-carvao-agua.webp" },
  { rotulo: "Snacks", img: "/marketing/site-snacks-chocolates.webp" },
  { rotulo: "Produto", img: "/marketing/site-produto.webp" },
];

const RECURSOS = [
  [Store, "Loja online por filial"],
  [QrCode, "Pix, cartão e NuPay"],
  [MessageCircle, "Pedido no WhatsApp"],
  [PackageCheck, "Estoque por filial"],
  [Truck, "Reposição da matriz"],
  [FileCheck2, "Compra com nota fiscal"],
  [BadgePercent, "Promoção por lote"],
  [Receipt, "Caixa (PDV) e totem"],
  [BarChart3, "Relatórios e ranking"],
  [Bell, "Alertas de estoque"],
  [Building2, "Matriz e filiais"],
  [Smartphone, "App instalável"],
] as const;

const PLANOS = [
  {
    nome: "Loja",
    para: "Uma adega",
    itens: ["1 loja com loja online própria", "Pix, cartão e NuPay", "Pedido no WhatsApp", "Caixa (PDV) e totem", "Estoque com histórico", "Relatórios de vendas"],
  },
  {
    nome: "Rede",
    para: "Matriz + até 5 filiais",
    destaque: true,
    itens: ["Tudo do plano Loja", "Matriz com visão da rede", "Reposição entre matriz e filiais", "Compras locais com nota fiscal", "Promoções por lote e prazo", "Ranking de filiais e produtos"],
  },
  {
    nome: "Rede+",
    para: "Redes maiores",
    itens: ["Tudo do plano Rede", "Filiais ilimitadas", "Domínio próprio", "Emissão de NFC-e", "Integração com marketplaces", "Suporte prioritário"],
  },
];

const PERGUNTAS = [
  ["Preciso instalar alguma coisa?", "Não. Funciona no navegador do computador, do tablet e do celular, e o cliente pode instalar a loja como app na tela inicial."],
  ["Cada filial vê os dados das outras?", "Não. Cada filial enxerga só o próprio estoque, pedidos e equipe. Só a matriz vê a rede inteira, e essa regra fica no banco de dados, não só na tela."],
  ["Como o dinheiro do Pix chega até mim?", "O pagamento cai na conta da sua empresa, pelo gateway que você escolher. O sistema confirma o pagamento e libera o pedido."],
  ["E se acabar a internet da loja?", "O caixa funciona no navegador e volta a sincronizar quando a conexão retorna (recurso em implantação para o go-live)."],
  ["Consigo controlar promoções?", "Sim. Você define o preço, quantas unidades entram na oferta e até quando. Acabou o lote ou o prazo, a promoção sai sozinha."],
];

function Secao({ id, children, className = "" }: { id?: string; children: ReactNode; className?: string }) {
  return (
    <section id={id} className={`relative z-10 mx-auto max-w-6xl px-6 ${className}`}>
      {children}
    </section>
  );
}

function Titulo({ k, t, d }: { k: string; t: ReactNode; d?: string }) {
  return (
    <div data-revelar className="revelar max-w-2xl">
      <p className="text-xs font-semibold uppercase tracking-[0.3em] text-marca">{k}</p>
      <h2 className="mt-4 font-display text-4xl font-semibold leading-[1.05] tracking-tight sm:text-6xl">{t}</h2>
      {d && <p className="mt-5 text-lg text-suave">{d}</p>}
    </div>
  );
}

export function Marketing() {
  useRevelar();
  const cliente = usePassoAtivo(PASSOS_CLIENTE.length);
  const gestao = usePassoAtivo(PASSOS_GESTAO.length);
  const [reduzido, setReduzido] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- preferência do sistema lida uma vez
    setReduzido(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  return (
    <main className="relative overflow-x-clip">
      <div className="ambiente" aria-hidden>
        <span />
      </div>
      {!reduzido && <Abertura />}
      <Holofote />

      {/* topo */}
      <nav className="relative z-20 mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icons/logo-24h.svg" alt="" className="h-9 w-9 rounded-xl" />
          <span className="font-display text-lg font-semibold">SuaAdega24hrs</span>
        </div>
        <Link href="/para-sua-adega/contato" className="rounded-full border border-marca/40 px-4 py-1.5 text-sm text-marca sm:hidden">
          Contato
        </Link>
        <div className="hidden gap-6 text-sm text-suave sm:flex">
          <a href="#cliente" className="hover:text-white">Loja online</a>
          <a href="#gestao" className="hover:text-white">Gestão</a>
          <a href="#planos" className="hover:text-white">Planos</a>
          <Link href="/para-sua-adega/contato" className="text-marca hover:text-amber-300">Contato</Link>
        </div>
      </nav>

      {/* herói: o carrossel 3D gira atrás do título */}
      <Secao className="flex min-h-[82dvh] flex-col items-center justify-center pb-16 pt-10 text-center">
        <span className="heroi-entra inline-flex items-center gap-2 rounded-full border border-marca/30 bg-black/40 px-3 py-1 text-xs font-medium text-marca backdrop-blur" style={{ animationDelay: "1.7s" }}>
          <Clock className="h-3.5 w-3.5" /> Feito para quem quer faturar enquanto dorme
        </span>
        <h1 className="titulo-heroi mt-6 font-display text-[13vw] font-bold uppercase leading-[0.86] tracking-[-0.04em] sm:text-[9vw] lg:text-[8.5rem]">
          {["Sua", "adega", "vende"].map((p, i) => (
            <span key={p} className="heroi-palavra mr-[0.22em]" style={{ animationDelay: `${1.75 + i * 0.08}s` }}>
              {p}
            </span>
          ))}
          <span className="heroi-palavra block bg-gradient-to-r from-amber-200 via-marca to-orange-500 bg-clip-text text-transparent" style={{ animationDelay: "2s" }}>
            24 horas.
          </span>
        </h1>
        <p className="heroi-entra mt-6 max-w-xl text-lg text-white/80 sm:text-xl" style={{ animationDelay: "2.25s" }}>
          O sistema é <strong className="text-white">seu</strong>, sem depender de marketplaces. Loja online para cada filial, Pix na hora, estoque que não erra e a matriz enxergando tudo.
        </p>
      </Secao>

      <TelasHeroi reduzido={reduzido} />

      {/* números */}
      <Secao className="pt-32">
        <div data-revelar className="revelar vidro grid grid-cols-2 gap-px overflow-hidden rounded-[2rem] lg:grid-cols-4">
          {[
            [<Contador key="a" ate={24} sufixo="h" />, "vendendo, todo dia"],
            [<Contador key="b" ate={3} />, "acessos: cliente, filial e matriz"],
            [<Contador key="c" ate={0} />, "vendas de produto que acabou"],
            [<Contador key="d" ate={100} sufixo="%" />, "das compras locais com nota"],
          ].map(([n, t], i) => (
            <div key={i} className="px-6 py-8 text-center">
              <div className="font-display text-5xl font-semibold text-marca">{n}</div>
              <div className="mt-2 text-sm text-suave">{t}</div>
            </div>
          ))}
        </div>
      </Secao>

      {/* a dor */}
      <Secao id="dor" className="pt-36">
        <Titulo k="Hoje" t={<>Do jeito que está, <span className="text-suave">o dinheiro escapa.</span></>} />
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["Pedido perdido no WhatsApp", "Cliente pergunta preço, manda endereço, some. Às 2h da manhã ninguém viu."],
            ["Vendeu o que não tinha", "O site, o balcão e o WhatsApp vendem do mesmo estoque sem saber um do outro."],
            ["Filial compra sem você saber", "Faltou cerveja, compraram na esquina. Por quanto? De quem? Cadê a nota?"],
            ["Promoção que não acaba", "O lote da oferta acabou faz tempo, e a loja continua vendendo abaixo do preço."],
          ].map(([t, d], i) => (
            <div key={t} data-revelar className="revelar vidro rounded-3xl p-6" style={{ transitionDelay: `${i * 90}ms` }}>
              <div className="font-display text-3xl font-semibold text-rose-300/80">0{i + 1}</div>
              <h3 className="mt-3 font-semibold">{t}</h3>
              <p className="mt-2 text-sm text-suave">{d}</p>
            </div>
          ))}
        </div>
      </Secao>

      {/* cliente: celular preso + passos */}
      <Secao id="cliente" className="pt-40">
        <Titulo k="Para o seu cliente" t={<>Pedir é tão fácil <span className="text-marca">quanto abrir a geladeira.</span></>} />
        <div className="mt-16 grid gap-10 lg:grid-cols-[400px_1fr] lg:gap-16">
          <div className="hidden lg:block">
            <div className="sticky top-[calc(50vh-330px)] flex justify-center">
              <Aparelho>
                {PASSOS_CLIENTE.map((p, i) => (
                  <Celular key={p.img} src={p.img} alt={p.titulo} ativo={i === cliente.ativo} />
                ))}
              </Aparelho>
            </div>
          </div>
          <div>
            {PASSOS_CLIENTE.map((p, i) => (
              <div
                key={p.titulo}
                data-passo={i}
                ref={(el) => void (cliente.refs.current[i] = el)}
                className={`flex flex-col justify-center py-10 transition-opacity duration-500 lg:min-h-[70vh] lg:py-0 ${i === cliente.ativo ? "opacity-100" : "lg:opacity-30"}`}
              >
                <div className="grid h-12 w-12 place-items-center rounded-2xl bg-marca/15 text-marca [&>svg]:h-6 [&>svg]:w-6">{p.icone}</div>
                <h3 className="mt-5 font-display text-3xl font-semibold sm:text-4xl">{p.titulo}</h3>
                <p className="mt-4 max-w-md text-lg text-suave">{p.texto}</p>
                {/* no celular a tela aparece junto do passo */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.img} alt="" className="mx-auto mt-6 w-[min(70vw,300px)] rounded-[2rem] border-[6px] border-stone-800 lg:hidden" />
              </div>
            ))}
          </div>
        </div>
      </Secao>

      {/* loja online no computador: variedade de produtos */}
      <Secao className="pt-40">
        <div className="grid items-end gap-8 lg:grid-cols-[1fr_auto]">
          <Titulo
            k="A sua loja online"
            t={<>Tudo o que a sua adega vende, <span className="text-marca">organizado e com foto.</span></>}
            d="Cervejas, destilados, vinhos, energéticos, gelo, carvão e snacks. Ofertas com selo, gelada ou natural, busca e página de cada produto. Com o seu nome, no seu endereço."
          />
          <div data-revelar className="revelar grid grid-cols-3 gap-6 text-center lg:mb-2">
            {[
              ["150+", "produtos"],
              ["8", "categorias"],
              ["100%", "com foto"],
            ].map(([n, t]) => (
              <div key={t}>
                <div className="font-display text-3xl font-semibold text-marca">{n}</div>
                <div className="text-xs text-suave">{t}</div>
              </div>
            ))}
          </div>
        </div>
        <div data-revelar className="revelar mt-10">
          <VitrineLoja />
        </div>
      </Secao>

      {/* gestão: navegador preso + passos */}
      <Secao id="gestao" className="pt-40">
        <Titulo
          k="Para você e sua equipe"
          t={<>Da matriz ao balcão, <span className="text-marca">tudo conversa.</span></>}
          d="Cada filial cuida da sua operação. A matriz enxerga a rede inteira, ao vivo."
        />
        <div className="mt-16 grid gap-10 lg:grid-cols-[1fr_minmax(0,1.35fr)]">
          <div className="order-2 lg:order-1">
            {PASSOS_GESTAO.map((p, i) => (
              <div
                key={p.titulo}
                data-passo={i}
                ref={(el) => void (gestao.refs.current[i] = el)}
                className={`flex flex-col justify-center py-10 transition-opacity duration-500 lg:min-h-[60vh] lg:py-0 ${i === gestao.ativo ? "opacity-100" : "lg:opacity-30"}`}
              >
                <span className="font-mono text-sm text-marca">0{i + 1}</span>
                <h3 className="mt-3 font-display text-3xl font-semibold sm:text-4xl">{p.titulo}</h3>
                <p className="mt-4 max-w-md text-lg text-suave">{p.texto}</p>
                {/* no celular a imagem aparece junto do passo */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.img} alt="" className="mt-6 rounded-2xl border border-white/10 lg:hidden" />
              </div>
            ))}
          </div>
          <div className="order-1 hidden lg:order-2 lg:block">
            <div className="sticky top-[18vh]">
              <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#0d0b0a] shadow-2xl shadow-black/70 [transform:perspective(1600px)_rotateY(-8deg)_rotateX(3deg)]">
                <div className="flex items-center gap-1.5 border-b border-white/10 px-4 py-3">
                  <span className="h-3 w-3 rounded-full bg-red-500/70" />
                  <span className="h-3 w-3 rounded-full bg-yellow-500/70" />
                  <span className="h-3 w-3 rounded-full bg-green-500/70" />
                  <span className="ml-3 rounded-md bg-white/5 px-3 py-0.5 text-xs text-suave">app.suaadega24hrs.com.br</span>
                </div>
                <div className="relative aspect-[1440/900]">
                  {PASSOS_GESTAO.map((p, i) => (
                    <Celular key={p.img} src={p.img} alt={p.titulo} ativo={i === gestao.ativo} />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </Secao>

      {/* caixa (PDV) e totem */}
      <Secao className="pt-40">
        <Titulo
          k="No balcão"
          t={<>O caixa que <span className="text-marca">não deixa fila.</span></>}
          d="O mesmo sistema vende no balcão e no totem, e baixa do mesmo estoque da loja online. Vendeu no caixa, some do site na hora."
        />
        <div className="mt-12 grid gap-6 lg:grid-cols-[1.45fr_1fr]">
          <figure data-revelar className="revelar">
            <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#0d0b0a] shadow-[0_40px_120px_-30px_rgba(0,0,0,0.9)]">
              <div className="flex items-center gap-1.5 border-b border-white/10 px-4 py-3">
                <span className="h-3 w-3 rounded-full bg-red-500/70" />
                <span className="h-3 w-3 rounded-full bg-yellow-500/70" />
                <span className="h-3 w-3 rounded-full bg-green-500/70" />
                <span className="ml-3 text-xs text-suave">Caixa · Filial Savassi</span>
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/marketing/pdv.webp" alt="Caixa (PDV) com produtos, carrinho e formas de pagamento" className="block w-full" />
            </div>
            <figcaption className="mt-3 text-sm text-suave">Caixa (PDV) no computador do balcão</figcaption>
          </figure>
          <figure data-revelar className="revelar" style={{ transitionDelay: "120ms" }}>
            <div className="rounded-[2rem] border-[10px] border-stone-800 bg-black shadow-2xl shadow-black/70">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/marketing/totem.webp" alt="Totem de autoatendimento" className="block w-full rounded-[1.3rem]" />
            </div>
            <figcaption className="mt-3 text-sm text-suave">Totem de autoatendimento no tablet da loja</figcaption>
          </figure>
        </div>
        <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["Busca e código de barras", "Achou, tocou, entrou no carrinho. Também lê o código de barras."],
            ["Pix, débito, crédito e dinheiro", "A forma de pagamento é escolhida com um toque no fechamento da venda."],
            ["Totem de autoatendimento", "O cliente monta o pedido sozinho no tablet da loja, sem fila no balcão."],
            ["Um estoque só", "Balcão, totem, site e app vendem do mesmo saldo, sem venda fantasma."],
          ].map(([t, d], i) => (
            <div key={t} data-revelar className="revelar vidro-leve rounded-2xl p-5" style={{ transitionDelay: `${i * 70}ms` }}>
              <h3 className="font-semibold">{t}</h3>
              <p className="mt-1.5 text-sm text-suave">{d}</p>
            </div>
          ))}
        </div>
      </Secao>

      {/* recursos */}
      <Secao className="pt-40">
        <Titulo k="Tudo incluso" t="Doze ferramentas. Um sistema." />
        <div className="mt-12 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {RECURSOS.map(([I, t], i) => (
            <div key={t} data-revelar className="revelar vidro-leve flex items-center gap-3 rounded-2xl px-4 py-4" style={{ transitionDelay: `${(i % 4) * 70}ms` }}>
              <I className="h-5 w-5 shrink-0 text-marca" />
              <span className="text-sm font-medium">{t}</span>
            </div>
          ))}
        </div>
      </Secao>

      {/* qualquer tela */}
      <Secao className="pt-40">
        <div data-revelar className="revelar vidro grid items-center gap-10 overflow-hidden rounded-[2.5rem] p-8 sm:p-12 lg:grid-cols-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-marca">Em qualquer tela</p>
            <h2 className="mt-4 font-display text-4xl font-semibold tracking-tight sm:text-5xl">No celular do cliente, no tablet do balcão, no computador do escritório.</h2>
            <p className="mt-4 text-suave">Sem instalar nada. O cliente ainda pode colocar a loja da sua adega na tela inicial, como um app.</p>
          </div>
          <div className="flex items-end justify-center gap-6 text-marca">
            <Smartphone className="h-20 w-20" strokeWidth={1.2} />
            <Tablet className="h-28 w-28" strokeWidth={1.2} />
            <Monitor className="h-36 w-36" strokeWidth={1.2} />
          </div>
        </div>
      </Secao>

      {/* confiança */}
      <Secao className="pt-40">
        <Titulo k="Segurança" t="Seu negócio protegido de verdade." />
        <div className="mt-12 grid gap-4 md:grid-cols-3">
          {[
            [Lock, "Cada filial no seu quadrado", "Uma filial nunca vê os pedidos, o estoque ou a equipe da outra. A regra fica no próprio banco de dados."],
            [ShieldCheck, "Pagamento à prova de truque", "O preço é sempre calculado pelo sistema e o pagamento só é confirmado pelo servidor, nunca pelo navegador do cliente."],
            [Zap, "Hospedado no Brasil", "Servidores em São Paulo: rápido para o seu cliente e para a sua equipe."],
          ].map(([I, t, d], i) => {
            const Icone = I as typeof Lock;
            return (
              <div key={t as string} data-revelar className="revelar vidro rounded-3xl p-7" style={{ transitionDelay: `${i * 90}ms` }}>
                <Icone className="h-7 w-7 text-marca" />
                <h3 className="mt-4 font-display text-xl font-semibold">{t as string}</h3>
                <p className="mt-2 text-sm text-suave">{d as string}</p>
              </div>
            );
          })}
        </div>
      </Secao>

      {/* planos */}
      <Secao id="planos" className="pt-40">
        <div className="text-center">
          <div className="mx-auto max-w-2xl">
            <p data-revelar className="revelar text-xs font-semibold uppercase tracking-[0.3em] text-marca">Planos</p>
            <h2 data-revelar className="revelar mt-4 font-display text-4xl font-semibold tracking-tight sm:text-6xl">Do tamanho da sua adega.</h2>
          </div>
        </div>
        <div className="mt-14 grid gap-5 lg:grid-cols-3">
          {PLANOS.map((p, i) => (
            <div
              key={p.nome}
              data-revelar
              className={`revelar relative flex flex-col rounded-[2rem] p-8 ${p.destaque ? "border border-marca/50 bg-gradient-to-b from-marca/15 to-white/[0.03] shadow-2xl shadow-marca/10" : "vidro"}`}
              style={{ transitionDelay: `${i * 100}ms` }}
            >
              {p.destaque && <span className="absolute -top-3 left-8 rounded-full bg-marca px-3 py-1 text-xs font-bold text-black">Mais escolhido</span>}
              <h3 className="font-display text-2xl font-semibold">{p.nome}</h3>
              <p className="text-sm text-suave">{p.para}</p>
              <ul className="mt-8 flex-1 space-y-3 text-sm">
                {p.itens.map((x) => (
                  <li key={x} className="flex gap-3">
                    <Check className={`mt-0.5 h-4 w-4 shrink-0 ${p.destaque ? "text-marca" : "text-emerald-400"}`} /> {x}
                  </li>
                ))}
              </ul>
              <Link
                href={`/para-sua-adega/contato?plano=${encodeURIComponent(p.nome)}`}
                className={`mt-8 inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-semibold transition ${
                  p.destaque ? "bg-marca text-black hover:bg-amber-300" : "border border-white/15 hover:border-marca/50 hover:text-marca"
                }`}
              >
                Entrar em contato <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ))}
        </div>
        <p className="mt-6 text-center text-sm text-suave">Valores sob medida para o tamanho da sua rede. Fale com a gente.</p>
      </Secao>

      {/* perguntas */}
      <Secao className="pt-40">
        <Titulo k="Dúvidas" t="Perguntas de quem toca adega." />
        <div className="mt-10 divide-y divide-white/10 rounded-3xl border border-white/10">
          {PERGUNTAS.map(([q, r]) => (
            <details key={q} className="group px-6 py-5 [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium">
                {q}
                <ChevronDown className="h-5 w-5 shrink-0 text-suave transition group-open:rotate-180" />
              </summary>
              <p className="mt-3 text-suave">{r}</p>
            </details>
          ))}
        </div>
      </Secao>

      {/* fechamento */}
      <Secao className="pb-16 pt-44">
        <div data-revelar className="revelar text-center">
          <h2 className="mx-auto max-w-3xl font-display text-5xl font-semibold leading-[1.02] tracking-tight sm:text-7xl">
            Enquanto a cidade dorme, <span className="text-marca">sua adega vende.</span>
          </h2>
          <Link href="/para-sua-adega/contato" className="mt-10 inline-flex items-center gap-2 rounded-full bg-marca px-8 py-4 font-semibold text-black shadow-lg shadow-marca/30 hover:bg-amber-300">
            Entrar em contato <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <footer className="mt-32 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-8 text-xs text-suave sm:flex-row">
          <span>SuaAdega24hrs · gestão e vendas para redes de adegas 24h</span>
          <span>Venda de bebidas alcoólicas proibida para menores de 18 anos.</span>
        </footer>
      </Secao>
    </main>
  );
}
