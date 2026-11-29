"use client";
import Link from "next/link";
import Lenis from "lenis";
import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { ArrowDownRight, ArrowRight, Plus } from "lucide-react";

/* ------------------------------------------------------------------ dados */

type Passo = { rotulo: string; titulo: string; texto: string; img: string; celular?: boolean; imgCelular?: string };

/** O que aparece "dentro da tela", na ordem da rolagem. */
const PASSOS: Passo[] = [
  {
    rotulo: "Loja online",
    titulo: "Cada filial com a sua loja",
    texto: "O cliente escolhe a filial mais perto e vê só o que tem no estoque dela. Com o seu nome, no seu endereço, sem marketplace no meio.",
    img: "/marketing/site-home.webp",
    imgCelular: "/marketing/loja-celular.webp",
  },
  {
    rotulo: "Catálogo",
    titulo: "Tudo o que a adega vende",
    texto: "Cervejas, destilados, vinhos, energéticos, gelo, carvão e snacks. Foto em todos, gelada ou natural, ofertas com selo.",
    img: "/marketing/site-cervejas.webp",
  },
  {
    rotulo: "Pix",
    titulo: "Pix com QR Code na hora",
    texto: "Pix, cartão ou NuPay sem ninguém atender. O Pix tem prazo, e o pedido não pago devolve o estoque sozinho.",
    img: "/marketing/pix-celular.webp",
    celular: true,
  },
  {
    rotulo: "WhatsApp",
    titulo: "Pedido pago cai no WhatsApp",
    texto: "O cliente envia o pedido pronto para o WhatsApp da filial: itens, total e o status “em preparação”.",
    img: "/marketing/pago-celular.webp",
    celular: true,
  },
  {
    rotulo: "Matriz",
    titulo: "A rede inteira numa tela",
    texto: "Faturamento do dia, pedidos, reposições pendentes e alertas de todas as filiais, ao vivo.",
    img: "/marketing/matriz.webp",
  },
  {
    rotulo: "Relatórios",
    titulo: "Saiba o que realmente vende",
    texto: "Vendas por dia, os 10 produtos campeões, formas de pagamento, horário de pico e ranking das filiais.",
    img: "/marketing/relatorios.webp",
  },
  {
    rotulo: "Caixa",
    titulo: "O caixa que não deixa fila",
    texto: "Busca, código de barras e Pix, débito, crédito ou dinheiro. Vendeu no balcão, some do site na hora.",
    img: "/marketing/pdv.webp",
  },
  {
    rotulo: "Totem",
    titulo: "Autoatendimento no balcão",
    texto: "O cliente monta o próprio pedido no tablet da loja. O mesmo estoque, a mesma operação.",
    img: "/marketing/totem.webp",
  },
];

const DORES = [
  ["Pedido perdido no WhatsApp", "Cliente pergunta preço, manda endereço, some. Às 2h da manhã ninguém viu."],
  ["Vendeu o que não tinha", "Site, balcão e WhatsApp vendem do mesmo estoque sem saber um do outro."],
  ["Filial compra sem você saber", "Faltou cerveja, compraram na esquina. Por quanto? De quem? Cadê a nota?"],
  ["Promoção que não acaba", "O lote da oferta acabou faz tempo e a loja continua vendendo abaixo do preço."],
  ["Refém de marketplace", "Comissão em cada pedido e o cliente é deles, não seu."],
];

const PILHA: [string, string[]][] = [
  ["Loja online", ["Uma loja por filial", "Carrinho por filial", "Gelada ou natural", "Busca", "Ofertas com selo", "App instalável", "Verificação 18+"]],
  ["Pagamentos", ["Pix com QR Code", "Cartão", "NuPay", "Pix com prazo", "Estoque devolvido se não pagar", "Pedido no WhatsApp"]],
  ["Estoque", ["Saldo por filial", "Histórico de movimentações", "Alertas de estoque baixo", "Sem venda fantasma", "Compra local com nota fiscal"]],
  ["Matriz e filiais", ["Visão da rede inteira", "Reposição total ou parcial", "Catálogo único", "Incluir em todas as filiais", "Promoção por lote e prazo"]],
  ["Balcão", ["Caixa (PDV)", "Código de barras", "Pix, débito, crédito, dinheiro", "Totem de autoatendimento"]],
  ["Gestão", ["Relatórios de vendas", "Top 10 produtos", "Ranking de filiais", "Horário de pico", "Exporta para planilha", "Equipe com papéis"]],
  ["Segurança", ["Cada filial no seu quadrado", "Preço calculado pelo sistema", "Pagamento confirmado pelo servidor", "Servidores no Brasil"]],
];

const PLANOS = [
  { nome: "Loja", para: "Uma adega", itens: ["1 loja com loja online", "Pix, cartão e NuPay", "Pedido no WhatsApp", "Caixa (PDV) e totem", "Estoque e relatórios"] },
  { nome: "Rede", para: "Matriz + até 5 filiais", destaque: true, itens: ["Tudo do plano Loja", "Matriz com visão da rede", "Reposição entre lojas", "Compras com nota fiscal", "Promoções e ranking"] },
  { nome: "Rede+", para: "Redes maiores", itens: ["Tudo do plano Rede", "Filiais ilimitadas", "Domínio próprio", "Emissão de NFC-e", "Suporte prioritário"] },
];

const PERGUNTAS = [
  ["Preciso instalar alguma coisa?", "Não. Funciona no navegador do computador, do tablet e do celular, e o cliente pode instalar a loja como app na tela inicial."],
  ["Cada filial vê os dados das outras?", "Não. Cada filial enxerga só o próprio estoque, pedidos e equipe. Só a matriz vê a rede inteira, e essa regra fica no banco de dados, não só na tela."],
  ["Como o dinheiro do Pix chega até mim?", "O pagamento cai na conta da sua empresa, pelo gateway que você escolher. O sistema confirma o pagamento e libera o pedido."],
  ["Preciso de marketplace?", "Não. A loja é sua, com o seu nome. Sem comissão por pedido e com o contato do cliente na sua mão."],
  ["Consigo controlar promoções?", "Sim. Você define o preço, quantas unidades entram na oferta e até quando. Acabou o lote ou o prazo, a promoção sai sozinha."],
];

/* ------------------------------------------------------------------ utilidades */

const limitar = (x: number) => Math.min(1, Math.max(0, x));
const faixa = (a: number, b: number, x: number) => limitar((x - a) / (b - a));
const suave = (t: number) => t * t * (3 - 2 * t);

function useMovimentoReduzido() {
  const [r, setR] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- preferência do sistema lida uma vez
    setR(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);
  return r;
}

/** Elementos com data-entra aparecem ao entrar na tela. */
function useEntrar() {
  useEffect(() => {
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => e.isIntersecting && (e.target.setAttribute("data-visivel", ""), io.unobserve(e.target))),
      { threshold: 0.12 },
    );
    document.querySelectorAll("[data-entra]").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
}

/** Progresso (0 a 1) de uma seção alta enquanto ela passa presa na tela. */
function useProgresso(ref: RefObject<HTMLElement | null>) {
  const [p, setP] = useState(0);
  useEffect(() => {
    let id = 0;
    const medir = () => {
      const el = ref.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const total = r.height - window.innerHeight;
      setP(total > 0 ? limitar(-r.top / total) : 0);
    };
    const rolar = () => {
      cancelAnimationFrame(id);
      id = requestAnimationFrame(medir);
    };
    rolar();
    window.addEventListener("scroll", rolar, { passive: true });
    window.addEventListener("resize", rolar);
    return () => {
      cancelAnimationFrame(id);
      window.removeEventListener("scroll", rolar);
      window.removeEventListener("resize", rolar);
    };
  }, [ref]);
  return p;
}

function Relogio() {
  const [agora, setAgora] = useState("");
  useEffect(() => {
    const f = () => setAgora(new Date().toLocaleTimeString("pt-BR", { timeZone: "America/Sao_Paulo" }).replace(/:/g, " : "));
    const id = setInterval(f, 1000);
    const t = setTimeout(f, 0);
    return () => {
      clearInterval(id);
      clearTimeout(t);
    };
  }, []);
  return <span>{agora || "-- : -- : --"}</span>;
}

/* ------------------------------------------------------------------ peças */

/** Abertura: relógio corre de 00:00 a 24:00 e a página "abre". */
function Abertura() {
  const [m, setM] = useState(0);
  const [saiu, setSaiu] = useState(false);
  useEffect(() => {
    const t0 = performance.now();
    let id = 0;
    const passo = (t: number) => {
      const k = Math.min(1, (t - t0) / 1400);
      setM(Math.round(1440 * (1 - Math.pow(1 - k, 2.4))));
      if (k < 1) id = requestAnimationFrame(passo);
      else setTimeout(() => setSaiu(true), 220);
    };
    id = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(id);
  }, []);
  return (
    <div className={`abertura fixed inset-0 z-[70] flex flex-col items-center justify-center bg-[#0a0b0d] ${saiu ? "abertura-sai" : ""}`} aria-hidden>
      <div className="mono text-xs text-white/40">[ abrindo a adega ]</div>
      <div className="mono mt-3 text-6xl tabular-nums text-white sm:text-8xl">
        {String(Math.floor(m / 60)).padStart(2, "0")}:{String(m % 60).padStart(2, "0")}
      </div>
      <div className="mt-6 h-px w-48 overflow-hidden bg-white/10">
        <div className="h-full bg-marca" style={{ width: `${(m / 1440) * 100}%` }} />
      </div>
    </div>
  );
}

/** Moldura fixa: logo, navegação, relógio ao vivo, legenda e progresso da rolagem. */
function Moldura() {
  const [p, setP] = useState(0);
  useEffect(() => {
    const f = () => setP(limitar(window.scrollY / Math.max(1, document.documentElement.scrollHeight - window.innerHeight)));
    window.addEventListener("scroll", f, { passive: true });
    return () => window.removeEventListener("scroll", f);
  }, []);
  return (
    <>
      <span className="canto left-3 top-3 border-l border-t" />
      <span className="canto right-3 top-3 border-r border-t" />
      <span className="canto bottom-3 left-3 border-b border-l" />
      <span className="canto bottom-3 right-3 border-b border-r" />
      <header className="fixed inset-x-0 top-0 z-50 flex items-center justify-between px-6 py-5 mix-blend-difference sm:px-8">
        <Link href="/para-sua-adega" className="flex items-center gap-2.5">
          <span className="grid h-8 w-8 place-items-center border border-white/60 text-[11px] font-bold">24</span>
          <span className="mono hidden text-xs sm:inline">SuaAdega24hrs</span>
        </Link>
        <nav className="mono hidden gap-7 text-xs md:flex">
          <a href="#tela" className="hover:opacity-60">Sistema</a>
          <a href="#pilha" className="hover:opacity-60">Recursos</a>
          <a href="#planos" className="hover:opacity-60">Planos</a>
          <Link href="/para-sua-adega/contato" className="hover:opacity-60">Contato +</Link>
        </nav>
        <div className="mono flex items-center gap-2 text-xs">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#4ade80]" />
          [ <Relogio /> ]
        </div>
      </header>
      <footer className="mono pointer-events-none fixed inset-x-0 bottom-0 z-50 hidden items-end justify-between px-8 py-5 text-[11px] text-white/60 mix-blend-difference md:flex">
        <span>Gestão e vendas · redes de adegas 24h</span>
        <span>Belo Horizonte · BR</span>
        <span className="flex items-center gap-3">
          <span className="relative h-px w-24 bg-white/20">
            <span className="absolute inset-y-0 left-0 bg-white" style={{ width: `${p * 100}%` }} />
          </span>
          {String(Math.round(p * 100)).padStart(3, "0")}%
        </span>
      </footer>
    </>
  );
}

/** Título que entra letra por letra, escondido por uma máscara. */
function Letras({ texto, atraso = 0 }: { texto: string; atraso?: number }) {
  return (
    <span className="inline-block overflow-hidden pb-[0.06em] align-bottom">
      {texto.split("").map((c, i) => (
        <span key={i} className="letra" style={{ animationDelay: `${atraso + i * 0.035}s` }}>
          {c === " " ? " " : c}
        </span>
      ))}
    </span>
  );
}

function Tela({ passo, visivel }: { passo: Passo; visivel: boolean }) {
  return (
    <div className={`absolute inset-0 transition-all duration-700 ease-out ${visivel ? "scale-100 opacity-100" : "scale-[1.03] opacity-0"}`}>
      {passo.celular ? (
        <div className="flex h-full items-center justify-center bg-[radial-gradient(ellipse_at_center,#2a1f0b_0%,#0a0b0d_70%)]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={passo.img} alt={passo.titulo} className="h-[86%] rounded-[2rem] border-[8px] border-stone-800 shadow-2xl shadow-black" />
        </div>
      ) : (
        <picture>
          {passo.imgCelular && <source media="(max-width: 767px)" srcSet={passo.imgCelular} />}
          <img src={passo.img} alt={passo.titulo} className="h-full w-full object-cover object-left-top" />
        </picture>
      )}
    </div>
  );
}

/**
 * Herói + "através da tela": um monitor pequeno atrás do título cresce até ocupar a tela inteira;
 * lá dentro passam a loja, o Pix, o WhatsApp, a matriz, os relatórios e o caixa.
 */
function AtravesDaTela({ reduzido }: { reduzido: boolean }) {
  const ref = useRef<HTMLElement>(null);
  const p = useProgresso(ref);
  const entrada = suave(faixa(0.02, 0.2, p)); // monitor cresce
  const tituloSai = faixa(0.0, 0.07, p);
  const palavras = faixa(0.09, 0.17, p) * (1 - faixa(0.21, 0.25, p));
  const passos = faixa(0.24, 0.97, p);
  const ativo = Math.min(PASSOS.length - 1, Math.floor(passos * PASSOS.length));
  const passo = PASSOS[ativo];

  // monitor: de uma tela pequena com moldura até a tela inteira
  const escala = 0.38 + 0.62 * entrada;
  const raio = 18 * (1 - entrada);
  const borda = 14 * (1 - entrada);

  return (
    <section ref={ref} id="tela" className="relative" style={{ height: reduzido ? "auto" : `${(PASSOS.length + 3) * 100}vh` }}>
      <div className={`${reduzido ? "relative" : "sticky top-0"} h-dvh overflow-hidden`}>
        {/* brilho atrás do monitor */}
        <div
          className="absolute left-1/2 top-[62%] h-[70vh] w-[90vw] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(251,191,36,0.22),transparent_65%)] blur-2xl"
          style={{ opacity: 1 - entrada }}
        />

        {/* monitor */}
        <div
          className="absolute inset-0 flex items-center justify-center"
          style={{ transform: `translateY(${(1 - entrada) * 14}vh) scale(${escala})`, transformOrigin: "50% 50%" }}
        >
          <div
            className="varredura relative h-full w-full overflow-hidden bg-black"
            style={{ borderRadius: raio, outline: `${borda}px solid #1b1c1f`, boxShadow: `0 0 ${80 * (1 - entrada)}px rgba(0,0,0,.9)` }}
          >
            {PASSOS.map((ps, i) => (
              <Tela key={ps.img} passo={ps} visivel={i === (entrada < 1 ? 0 : ativo)} />
            ))}
            {/* escurece a tela enquanto o título está na frente */}
            <div className="absolute inset-0 bg-[#0a0b0d]" style={{ opacity: 0.72 * (1 - entrada) }} />
            <div className="absolute inset-x-0 bottom-0 h-3/4 bg-gradient-to-t from-black via-black/70 to-transparent" style={{ opacity: entrada }} />
          </div>
        </div>

        {/* título do herói */}
        <div
          className="pointer-events-none absolute inset-0 flex flex-col justify-center px-6 sm:px-10"
          style={{ opacity: 1 - tituloSai, transform: `translateY(${-tituloSai * 12}vh)` }}
        >
          <div className="mono text-xs text-marca">[ Feito para quem quer faturar enquanto dorme ]</div>
          <h1 className="cartaz mt-5 whitespace-nowrap text-[10.8vw] text-white">
            <Letras texto="SuaAdega" atraso={1.7} />
            <br />
            <span className="text-marca">
              <Letras texto="24 horas" atraso={2.0} />
            </span>
          </h1>
          <div className="mt-8 flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <p className="max-w-md text-base text-white/75 sm:text-lg">
              O sistema é <strong className="text-white">seu</strong>, sem depender de marketplaces. Loja online para cada filial, Pix na hora, estoque que não erra e a matriz enxergando tudo.
            </p>
            <div className="mono flex items-center gap-2 text-xs text-white/60">
              Role para entrar <ArrowDownRight className="h-4 w-4" />
            </div>
          </div>
        </div>

        {/* "através da tela" */}
        <div className="pointer-events-none absolute inset-0 flex flex-col justify-center px-6 sm:px-10" style={{ opacity: palavras }}>
          <div className="cartaz whitespace-nowrap text-[12vw] text-white" style={{ transform: `translateX(${(1 - palavras) * -20}vw)` }}>
            Através
          </div>
          <div className="cartaz self-end whitespace-nowrap text-[12vw] text-marca" style={{ transform: `translateX(${(1 - palavras) * 20}vw)` }}>
            da tela
          </div>
        </div>

        {/* legenda de cada passo, dentro da tela */}
        <div className="absolute inset-x-0 bottom-0 px-6 pb-16 sm:px-10 md:pb-20" style={{ opacity: faixa(0.22, 0.26, p) }}>
          <div className="mono text-xs text-marca">
            [ {String(ativo + 1).padStart(2, "0")} / {String(PASSOS.length).padStart(2, "0")} ] {passo.rotulo}
          </div>
          <h2 key={ativo} className="cartaz-estreito mt-3 text-5xl text-white sm:text-7xl">
            {passo.titulo}
          </h2>
          <p className="mt-3 max-w-xl text-sm text-white/75 sm:text-base">{passo.texto}</p>
          <div className="mt-6 flex gap-1.5">
            {PASSOS.map((_, i) => (
              <span key={i} className={`h-0.5 flex-1 ${i <= ativo ? "bg-marca" : "bg-white/15"}`} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function Contador({ ate, sufixo = "" }: { ate: number; sufixo?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [v, setV] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const f = (t: number) => {
        const k = Math.min(1, (t - t0) / 1400);
        setV(Math.round(ate * (1 - Math.pow(1 - k, 3))));
        if (k < 1) requestAnimationFrame(f);
      };
      requestAnimationFrame(f);
    });
    io.observe(el);
    return () => io.disconnect();
  }, [ate]);
  return (
    <span ref={ref}>
      {v}
      {sufixo}
    </span>
  );
}

function Rotulo({ children }: { children: ReactNode }) {
  return <div className="mono text-xs text-white/50">[ {children} ]</div>;
}

/* ------------------------------------------------------------------ página */

export function Marketing() {
  const reduzido = useMovimentoReduzido();
  useEntrar();

  // rolagem macia, como nos sites de agência
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
    let id = 0;
    const loop = (t: number) => {
      lenis.raf(t);
      id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    // âncoras do menu também deslizam
    const clique = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest("a[href^='#']") as HTMLAnchorElement | null;
      if (!a) return;
      e.preventDefault();
      lenis.scrollTo(a.getAttribute("href")!, { offset: -40 });
    };
    document.addEventListener("click", clique);
    return () => {
      cancelAnimationFrame(id);
      document.removeEventListener("click", clique);
      lenis.destroy();
    };
  }, []);

  return (
    <main className="relative overflow-x-clip text-white">
      {!reduzido && <Abertura />}
      <div className="grao" aria-hidden />
      <Moldura />

      <AtravesDaTela reduzido={reduzido} />

      {/* números */}
      <section className="relative border-y border-white/10">
        <div className="mx-auto grid max-w-[1400px] grid-cols-2 divide-white/10 md:grid-cols-4 md:divide-x">
          {[
            [<Contador key="a" ate={24} sufixo="h" />, "Vendendo todo dia"],
            [<Contador key="b" ate={0} sufixo="%" />, "De comissão para marketplace"],
            [<Contador key="c" ate={0} />, "Vendas de produto que acabou"],
            [<Contador key="d" ate={100} sufixo="%" />, "Das compras locais com nota"],
          ].map(([n, t], i) => (
            <div key={i} data-entra className="entra px-6 py-12 sm:px-10" style={{ transitionDelay: `${i * 80}ms` }}>
              <div className="cartaz text-6xl text-white sm:text-7xl">{n}</div>
              <div className="mono mt-4 text-xs text-white/55">{t}</div>
            </div>
          ))}
        </div>
      </section>

      {/* dores */}
      <section className="mx-auto max-w-[1400px] px-6 pt-36 sm:px-10">
        <Rotulo>O problema</Rotulo>
        <h2 data-entra className="entra cartaz mt-6 text-[11vw] text-white lg:text-[9rem]">
          O dinheiro <span className="text-white/30">escapa.</span>
        </h2>
        <div className="mt-16 border-t border-white/10">
          {DORES.map(([t, d], i) => (
            <div key={t} data-entra className="entra group grid gap-3 border-b border-white/10 py-8 md:grid-cols-[120px_1fr_1fr] md:items-baseline" style={{ transitionDelay: `${i * 60}ms` }}>
              <span className="mono text-xs text-marca">[ {String(i + 1).padStart(2, "0")} ]</span>
              <h3 className="cartaz-estreito text-4xl text-white transition group-hover:translate-x-2 sm:text-5xl">{t}</h3>
              <p className="text-white/60 md:text-lg">{d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* recursos em pilha, com etiquetas */}
      <section id="pilha" className="mx-auto max-w-[1400px] px-6 pt-40 sm:px-10">
        <Rotulo>Tudo incluso</Rotulo>
        <h2 data-entra className="entra cartaz mt-6 text-[11vw] text-white lg:text-[9rem]">
          Um sistema. <span className="text-marca">Sem remendo.</span>
        </h2>
        <div className="mt-16">
          {PILHA.map(([titulo, itens], i) => (
            <div key={titulo} data-entra className="entra grid gap-4 border-t border-white/10 py-7 lg:grid-cols-[minmax(0,420px)_1fr] lg:items-center" style={{ transitionDelay: `${i * 50}ms` }}>
              <h3 className="cartaz text-4xl text-white sm:text-5xl">{titulo}</h3>
              <div className="flex flex-wrap gap-2">
                {itens.map((x) => (
                  <span key={x} className="etiqueta">
                    {x}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* planos */}
      <section id="planos" className="mx-auto max-w-[1400px] px-6 pt-40 sm:px-10">
        <Rotulo>Planos</Rotulo>
        <h2 data-entra className="entra cartaz mt-6 text-[11vw] text-white lg:text-[9rem]">
          Do seu <span className="text-marca">tamanho.</span>
        </h2>
        <div className="mt-16 grid border-t border-white/10 lg:grid-cols-3 lg:divide-x lg:divide-white/10">
          {PLANOS.map((p, i) => (
            <div key={p.nome} data-entra className={`entra flex flex-col border-b border-white/10 p-8 lg:border-b-0 ${p.destaque ? "bg-marca/[0.07]" : ""}`} style={{ transitionDelay: `${i * 90}ms` }}>
              <div className="mono flex items-center justify-between text-xs text-white/50">
                <span>[ {String(i + 1).padStart(2, "0")} ]</span>
                {p.destaque && <span className="text-marca">Mais escolhido</span>}
              </div>
              <h3 className="cartaz mt-6 text-6xl text-white">{p.nome}</h3>
              <p className="mono mt-2 text-xs text-white/55">{p.para}</p>
              <ul className="mt-8 flex-1 space-y-3">
                {p.itens.map((x) => (
                  <li key={x} className="flex items-center gap-3 text-white/80">
                    <Plus className="h-3.5 w-3.5 text-marca" /> {x}
                  </li>
                ))}
              </ul>
              <Link
                href={`/para-sua-adega/contato?plano=${encodeURIComponent(p.nome)}`}
                className={`mono mt-10 flex items-center justify-between border px-5 py-4 text-xs transition ${
                  p.destaque ? "border-marca bg-marca text-black hover:bg-amber-300" : "border-white/25 hover:border-white"
                }`}
              >
                Entrar em contato <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ))}
        </div>
        <p className="mono mt-6 text-xs text-white/45">Valores sob medida para o tamanho da sua rede.</p>
      </section>

      {/* perguntas */}
      <section className="mx-auto max-w-[1400px] px-6 pt-40 sm:px-10">
        <Rotulo>Dúvidas</Rotulo>
        <div className="mt-10 border-t border-white/10">
          {PERGUNTAS.map(([q, r]) => (
            <details key={q} className="group border-b border-white/10 py-6 [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6">
                <span className="cartaz-estreito text-2xl text-white sm:text-4xl">{q}</span>
                <Plus className="h-6 w-6 shrink-0 text-marca transition group-open:rotate-45" />
              </summary>
              <p className="mt-4 max-w-2xl text-white/65 sm:text-lg">{r}</p>
            </details>
          ))}
        </div>
      </section>

      {/* fechamento */}
      <section className="mx-auto max-w-[1400px] px-6 pb-32 pt-44 sm:px-10">
        <Rotulo>Vamos conversar</Rotulo>
        <h2 data-entra className="entra cartaz mt-6 text-[10vw] text-white">
          Fature <br />
          <span className="text-marca">enquanto dorme.</span>
        </h2>
        <Link
          href="/para-sua-adega/contato"
          className="mono mt-12 inline-flex items-center gap-4 border border-marca bg-marca px-8 py-5 text-sm text-black transition hover:bg-amber-300"
        >
          Entrar em contato <ArrowRight className="h-4 w-4" />
        </Link>
        <div className="mono mt-28 flex flex-col justify-between gap-2 border-t border-white/10 pt-6 text-[11px] text-white/45 sm:flex-row">
          <span>SuaAdega24hrs · gestão e vendas para redes de adegas 24h</span>
          <span>Venda de bebidas alcoólicas proibida para menores de 18 anos</span>
        </div>
      </section>
    </main>
  );
}
