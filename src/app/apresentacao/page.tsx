import Link from "next/link";
import type { ReactNode } from "react";
import {
  ArrowRight, Boxes, Building2, Cloud, Code2, Container, Database, GitBranch, Layers, Lock, Network,
  CircleCheck, CircleX, FlaskConical, Globe, Monitor, QrCode, Radio, Receipt, Rocket, ShieldCheck, ShoppingBag, Smartphone, Sparkles, Store, Tag, Timer, Workflow, Zap,
} from "lucide-react";

import { AbasCodigo, type CardCodigo } from "./abas-codigo";
import { Realce } from "./codigo";
import { AbasTestes, type GrupoTela } from "./abas-testes";
import { resultadosDosTestes } from "./testes";
import { bloco, listar, trecho, type Parte } from "./trechos";

export const metadata = { title: "Apresentação do projeto" };

// No preview de uma branch, o link do app aponta para o preview do app da mesma branch
const REF = process.env.VERCEL_GIT_COMMIT_REF;
const URL_APP =
  process.env.VERCEL_ENV === "preview" && REF
    ? `https://suaadega24hrs-app-git-${REF.toLowerCase().replace(/[^a-z0-9-]/g, "-")}-up-rp.vercel.app`
    : "https://suaadega24hrs-app.vercel.app";

const M3 = "supabase/migrations/20261128000003_matriz_filiais.sql";
const M4 = "supabase/migrations/20261128000004_compras_locais.sql";
const M6 = "supabase/migrations/20261128000006_promocoes.sql";

const comNota = (p: Parte, nota?: string) => ({ arquivo: p.arquivo, linha: p.linha, nota, html: <Realce codigo={p.codigo} /> });

function gruposDeTeste(): GrupoTela[] {
  const icones: Record<string, ReactNode> = {
    banco: <Database className="h-6 w-6" />,
    api: <Globe className="h-6 w-6" />,
    front: <Monitor className="h-6 w-6" />,
  };
  return resultadosDosTestes().map((g) => ({
    id: g.id,
    titulo: g.titulo,
    ferramenta: g.ferramenta,
    quando: g.quando,
    total: g.testes.length,
    passaram: g.testes.filter((t) => t.ok).length,
    icone: icones[g.id],
    cards: g.testes.map((t, i) => {
      const codigo = t.arquivo.endsWith("casos.mjs") ? bloco(t.arquivo, `nome: "${t.nome}"`, 1) : bloco(t.arquivo, t.nome);
      return {
        id: `${g.id}-${i}`,
        icone: t.ok ? <CircleCheck className="h-4 w-4 text-emerald-400" /> : <CircleX className="h-4 w-4 text-rose-400" />,
        titulo: t.nome,
        texto: [t.suite, `${t.ms} ms`].filter(Boolean).join(" · "),
        partes: [comNota(codigo, t.ok ? "✓ passou na última execução" : "✗ falhou na última execução")],
      };
    }),
  }));
}

const dataBR = (iso?: string) =>
  iso ? new Date(iso).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" }) : "—";

/** Cada card aponta para o código que de fato implementa aquela decisão (lido do repositório no build). */
function cardsKnowHow(): CardCodigo[] {
  const ic = "h-5 w-5";
  return [
    {
      id: "regras",
      icone: <ShieldCheck className={ic} />,
      titulo: "Regra de negócio dentro do banco",
      texto: "Venda, reposição, compra local e promoção são funções SQL transacionais. Se uma etapa falha, nada é gravado pela metade.",
      partes: [
        comNota(trecho(M6, "create or replace function criar_pedido(", 14), "A venda inteira é uma função do Postgres: o servidor chama uma vez e ela roda numa única transação."),
        comNota(trecho(M6, "select * into v_tenant from tenants where slug = p_tenant_slug", 9), "As regras são checadas antes de gravar qualquer coisa. Um raise exception desfaz tudo."),
        comNota(trecho(M4, "if coalesce(p_compra->>'nota_path', '') = ''", 3), "Compra local: sem nota fiscal anexada, a entrada de estoque nem começa."),
      ],
    },
    {
      id: "concorrencia",
      icone: <Lock className={ic} />,
      titulo: "Concorrência sem venda fantasma",
      texto: "Baixa de estoque atômica e lote de promoção travado na linha. Duas vendas simultâneas do último item: só uma passa.",
      partes: [
        comNota(trecho(M6, "update estoque set quantidade = quantidade - v_qtd", 4), "A condição quantidade >= v_qtd fica DENTRO do update: confere e baixa numa só operação atômica. Se outro pedido levou o item antes, nenhuma linha é afetada e a venda é recusada."),
        comNota(trecho(M6, "-- promoção vigente (trava o lote", 7), "O lote da promoção é travado com FOR UPDATE: a segunda compra espera a primeira terminar e enxerga o lote já descontado."),
      ],
    },
    {
      id: "preco",
      icone: <Receipt className={ic} />,
      titulo: "Preço nunca vem do navegador",
      texto: "O carrinho manda só produto e quantidade. Preço, promoção e taxa são recalculados no servidor.",
      partes: [
        comNota(trecho("src/app/actions/pedidos.ts", "itens: { produto_id: string; quantidade: number; gelada: boolean }[];", 1), "O que o navegador consegue enviar: não existe campo de preço."),
        comNota(trecho("src/app/actions/pedidos.ts", "if (p.itens.some((i) => !Number.isInteger(i.quantidade)", 1), "Quantidade validada no servidor antes de chegar ao banco."),
        comNota(trecho(M6, "values (v_pedido, v_prod.id, v_prod.nome, v_prod.preco", 2, -1), "O preço gravado no pedido vem da tabela de produtos (v_prod.preco) ou da promoção vigente."),
      ],
    },
    {
      id: "tenant",
      icone: <Network className={ic} />,
      titulo: "Multiempresa e multifilial",
      texto: "Tenant + loja em todas as tabelas. Uma nova filial é um cadastro e já nasce com loja online em /f/<filial>.",
      partes: [
        comNota(trecho(M3, "create or replace function pode_na_loja", 9), "Uma função decide se o usuário logado pode agir naquela filial: membro da própria loja ou da matriz."),
        comNota(trecho(M3, "create policy pedidos_equipe on pedidos", 7), "Row Level Security: o próprio Postgres filtra cada consulta. Mesmo com um bug na tela, a filial não vê pedidos de outra."),
      ],
    },
    {
      id: "versionado",
      icone: <GitBranch className={ic} />,
      titulo: "Banco versionado",
      texto: "10 migrações SQL em sequência, seed gerado por script e dados de apresentação recriáveis com um clique.",
      partes: [
        comNota(listar("supabase/migrations"), "Cada mudança no banco é um arquivo numerado, aplicado em ordem. Qualquer ambiente novo é recriado do zero."),
        comNota(trecho("package.json", '"seed:gerar"', 1), "O catálogo de 150 produtos e o estoque de cada filial são gerados por script a partir de um JSON."),
        comNota(trecho("supabase/demo.sql", "revoke all on function demo_reiniciar", 2), "O botão “Recriar dados de exemplo” só pode ser chamado pelo servidor (service_role), nunca pelo navegador."),
      ],
    },
    {
      id: "variante",
      icone: <Workflow className={ic} />,
      titulo: "Uma base, dois produtos",
      texto: "Uma variável de ambiente transforma o mesmo código no site da empresa ou no app só de loja do cliente.",
      partes: [
        comNota(trecho("src/lib/supabase/config.ts", 'export const VARIANTE', 6, -5), "Dois projetos no Vercel apontam para o mesmo repositório; só muda NEXT_PUBLIC_VARIANTE."),
        comNota(trecho("src/proxy.ts", 'if (process.env.NEXT_PUBLIC_VARIANTE === "app")', 4), "No app do cliente, qualquer rota da área administrativa simplesmente não existe."),
      ],
    },
  ];
}

const NUMEROS = [
  ["29", "telas"],
  ["32", "funções SQL"],
  ["43", "políticas RLS"],
  ["150", "produtos no catálogo"],
  ["34", "testes automatizados"],
  ["~11k", "linhas de código"],
];

const STACK = [
  { i: Layers, n: "Next.js 16", d: "App Router, React Server Components e Server Actions. Sem API intermediária: a tela fala direto com o servidor." },
  { i: Code2, n: "React 19 + TypeScript", d: "Tipagem de ponta a ponta, com rotas e parâmetros tipados pelo próprio framework." },
  { i: Sparkles, n: "Tailwind CSS 4", d: "Design system próprio em vidro fosco, responsivo do celular ao monitor do caixa." },
  { i: Database, n: "Supabase · Postgres", d: "Banco relacional, autenticação, Storage de fotos e notas fiscais e Realtime." },
  { i: Lock, n: "Row Level Security", d: "O isolamento entre filiais é garantido pelo banco, não só pela interface." },
  { i: Timer, n: "pg_cron", d: "Rotinas no próprio banco: expira Pix não pago e encerra promoções vencidas." },
  { i: Cloud, n: "Vercel", d: "Deploy automático a cada push, CDN global e link de preview por branch." },
  { i: Container, n: "Docker", d: "Imagem standalone e docker-compose para rodar na infraestrutura da empresa." },
  { i: Smartphone, n: "PWA", d: "App do cliente instalável, gerado da mesma base de código do site." },
];

const PERSONAS = [
  {
    i: ShoppingBag,
    t: "Cliente",
    c: "text-amber-300",
    f: ["Loja online de cada filial", "Carrinho separado por filial", "Pix com QR Code, cartão e NuPay (simulados)", "Pedido enviado ao WhatsApp da loja"],
  },
  {
    i: Store,
    t: "Filial",
    c: "text-sky-300",
    f: ["Pedidos e caixa (PDV) com totem", "Estoque próprio com histórico", "Compra local com nota fiscal obrigatória", "Pede reposição à matriz e recebe alertas"],
  },
  {
    i: Building2,
    t: "Matriz",
    c: "text-emerald-300",
    f: ["Visão de toda a rede ao vivo", "Catálogo único e “incluir em todas as filiais”", "Promoções por lote de unidades e prazo", "Atividade e notas de cada filial"],
  },
];

const VITRINE = [
  "corona-extra-long-neck-330ml",
  "gin-tanqueray-london-dry-750ml",
  "whisky-johnnie-walker-black-label-1l",
  "chandon-brut-750ml",
  "heineken-long-neck-330ml",
];

const ARQ = [
  { i: Smartphone, a: "Cliente", b: "Site, app PWA e totem" },
  { i: Zap, a: "Next.js", b: "RSC + Server Actions · Vercel ou Docker" },
  { i: Database, a: "Postgres", b: "RLS + funções transacionais" },
  { i: Radio, a: "Serviços", b: "Storage · Realtime · pg_cron" },
];

export default function Apresentacao() {
  return (
    <main className="relative min-h-dvh overflow-hidden">
      <div className="ambiente" aria-hidden>
        <span />
      </div>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage: "linear-gradient(#fff 1px,transparent 1px),linear-gradient(90deg,#fff 1px,transparent 1px)",
          backgroundSize: "56px 56px",
          maskImage: "radial-gradient(ellipse at top, black 20%, transparent 70%)",
        }}
      />

      <div className="relative mx-auto max-w-6xl px-6">
        {/* topo */}
        <nav className="flex items-center justify-between py-6">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/icons/logo-24h.svg" alt="" className="h-9 w-9 rounded-xl" />
            <span className="font-display text-lg font-semibold">SuaAdega24hrs</span>
          </div>
          <div className="flex gap-2">
            <Link href="/para-sua-adega" className="vidro-leve rounded-full px-4 py-2 text-sm text-white/80 hover:text-white">
              Página comercial
            </Link>
            <a href="https://github.com/mecamateus/SuaAdega24hrs" className="vidro-leve rounded-full px-4 py-2 text-sm text-white/80 hover:text-white">
              GitHub
            </a>
          </div>
        </nav>

        {/* hero */}
        <header className="grid items-center gap-12 pb-16 pt-10 lg:grid-cols-[1.15fr_1fr] lg:pt-16">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-marca/30 bg-marca/10 px-3 py-1 text-xs font-medium text-marca">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-marca" /> Demonstração ao vivo · dados reais no Postgres
            </span>
            <h1 className="mt-6 font-display text-5xl font-semibold leading-[1.02] tracking-tight sm:text-7xl">
              Uma rede de adegas
              <span className="block bg-gradient-to-r from-amber-200 via-marca to-orange-500 bg-clip-text text-transparent">
                num só sistema.
              </span>
            </h1>
            <p className="mt-6 max-w-xl text-lg text-suave">
              Matriz, filiais, loja online, caixa e estoque conectados em tempo real. Construído com Next.js 16, React 19 e
              Postgres, com as regras críticas protegidas dentro do banco.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link href="/" className="group inline-flex items-center gap-2 rounded-full bg-marca px-6 py-3 font-semibold text-black shadow-lg shadow-marca/30">
                Abrir a loja <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
              </Link>
              <Link href="/login" className="vidro rounded-full px-6 py-3 font-medium">Área da empresa</Link>
              <a href={URL_APP} className="vidro rounded-full px-6 py-3 font-medium">App do cliente</a>
            </div>
          </div>

          <div className="relative mx-auto h-[360px] w-full max-w-md">
            <div className="absolute inset-6 rounded-[2.5rem] bg-gradient-to-br from-marca/30 via-orange-500/10 to-transparent blur-3xl" />
            <div className="vidro absolute inset-0 rounded-[2.5rem]" />
            <div className="absolute inset-x-6 bottom-6 top-14 z-20 flex items-end justify-center">
              {VITRINE.map((s, k) => (
                <div key={s} className={`-mx-1 w-1/5 ${["h-[74%]", "h-[90%]", "h-full", "h-[90%]", "h-[74%]"][k]} ${k === 2 ? "z-10" : ""}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`/produtos/${s}.webp`}
                    alt=""
                    className="h-full w-full object-cover drop-shadow-[0_24px_30px_rgba(0,0,0,.65)]"
                  />
                </div>
              ))}
            </div>
            <div className="absolute -left-5 bottom-8 z-50 rounded-2xl border border-white/10 bg-stone-900/90 px-4 py-3 text-sm shadow-xl backdrop-blur-md">
              <div className="text-xs text-suave">Pedido #231 · Pix</div>
              <div className="font-semibold text-emerald-300">Pago · em preparação</div>
            </div>
            <div className="absolute -right-5 top-6 z-50 rounded-2xl border border-white/10 bg-stone-900/90 px-4 py-3 text-sm shadow-xl backdrop-blur-md">
              <div className="text-xs text-suave">Promoção</div>
              <div className="font-semibold text-marca">-15% · 24 un.</div>
            </div>
          </div>
        </header>

        {/* números */}
        <section className="vidro grid grid-cols-2 gap-px overflow-hidden rounded-[2rem] sm:grid-cols-3 lg:grid-cols-6">
          {NUMEROS.map(([n, t]) => (
            <div key={t} className="px-5 py-6 text-center">
              <div className="font-display text-3xl font-semibold text-marca">{n}</div>
              <div className="mt-1 text-xs uppercase tracking-wider text-suave">{t}</div>
            </div>
          ))}
        </section>

        {/* personas */}
        <section className="mt-28">
          <Titulo k="O produto" t="Três acessos, uma operação" d="Cada perfil vê exatamente o que precisa. Tudo conversa com o mesmo estoque." />
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {PERSONAS.map((p) => (
              <div key={p.t} className="vidro group rounded-[2rem] p-7 transition hover:-translate-y-1">
                <p.i className={`h-8 w-8 ${p.c}`} />
                <h3 className="mt-5 font-display text-2xl font-semibold">{p.t}</h3>
                <ul className="mt-4 space-y-2.5 text-sm text-white/80">
                  {p.f.map((x) => (
                    <li key={x} className="flex gap-2.5">
                      <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-current ${p.c}`} /> {x}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        {/* stack */}
        <section className="mt-28">
          <Titulo k="Tecnologias" t="Stack moderna, escolhida a dedo" d="Ferramentas atuais do mercado, cada uma resolvendo um problema concreto do negócio." />
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {STACK.map((s) => (
              <div key={s.n} className="vidro-leve flex gap-4 rounded-3xl p-5 transition hover:bg-white/[0.06]">
                <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-marca/15 text-marca">
                  <s.i className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-semibold">{s.n}</h3>
                  <p className="mt-1 text-sm text-suave">{s.d}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* know-how */}
        <section className="mt-28">
          <Titulo k="Know-how" t="Engenharia por trás da vitrine" d="As decisões que deixam o sistema confiável quando a operação é real." />
          <div className="mt-10">
            <AbasCodigo cards={cardsKnowHow()} />
          </div>
        </section>

        {/* arquitetura */}
        <section className="mt-28">
          <Titulo k="Arquitetura" t="Do clique ao banco em quatro camadas" d="Servidor sem estado: escala horizontal no Vercel ou em quantos containers a empresa quiser." />
          <div className="mt-10 grid gap-4 sm:grid-cols-4">
            {ARQ.map((x, i) => (
              <div key={x.a} className="vidro relative rounded-3xl p-6 text-center">
                <x.i className="mx-auto h-7 w-7 text-marca" />
                <div className="mt-3 font-semibold">{x.a}</div>
                <div className="mt-1 text-xs text-suave">{x.b}</div>
                {i < 3 && (
                  <ArrowRight className="absolute -right-4 top-1/2 z-10 hidden h-5 w-5 -translate-y-1/2 text-marca sm:block" />
                )}
              </div>
            ))}
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            {[
              [Rocket, "Push na main", "→ build e deploy em ~1 min"],
              [QrCode, "Pix BR Code", "→ QR Code com CRC16 gerado no servidor"],
              [Tag, "Promoção por lote", "→ encerra sozinha ao esgotar ou vencer"],
            ].map(([I, a, b]) => {
              const Icone = I as typeof Rocket;
              return (
                <div key={a as string} className="vidro-leve flex items-center gap-3 rounded-2xl px-5 py-4 text-sm">
                  <Icone className="h-4 w-4 shrink-0 text-marca" />
                  <span className="font-medium">{a as string}</span>
                  <span className="text-suave">{b as string}</span>
                </div>
              );
            })}
          </div>
        </section>

        {/* testes */}
        <section className="mt-28">
          <Titulo
            k="Testes"
            t="Provado, não prometido"
            d="Três suítes automáticas: regras do banco num Postgres real, contrato da API contra a especificação OpenAPI e fluxos do usuário num navegador de verdade. Clique em um teste para ver o código."
          />
          {(() => {
            const grupos = gruposDeTeste();
            const total = grupos.reduce((n, g) => n + g.total, 0);
            const ok = grupos.reduce((n, g) => n + g.passaram, 0);
            const ultima = grupos.map((g) => g.quando).filter(Boolean).sort().at(-1);
            return (
              <>
                <div className="mt-8 flex flex-wrap items-center gap-3 text-sm">
                  <span className="inline-flex items-center gap-2 rounded-full bg-emerald-400/15 px-4 py-1.5 font-semibold text-emerald-300">
                    <FlaskConical className="h-4 w-4" /> {ok} de {total} testes passando
                  </span>
                  <span className="text-suave">última execução: {dataBR(ultima)}</span>
                  <a href="/api-docs/index.html" className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-white/10 px-4 py-1.5 text-white/80 hover:border-marca/40 hover:text-marca">
                    Especificação da API no Swagger <ArrowRight className="h-3.5 w-3.5" />
                  </a>
                </div>
                <div className="mt-6">
                  <AbasTestes grupos={grupos} />
                </div>
              </>
            );
          })()}
        </section>

        {/* CTA */}
        <section className="relative mt-28 overflow-hidden rounded-[2.5rem] border border-marca/20 bg-gradient-to-br from-marca/20 via-orange-600/10 to-transparent p-10 text-center sm:p-14">
          <Boxes className="mx-auto h-10 w-10 text-marca" />
          <h2 className="mx-auto mt-5 max-w-2xl font-display text-4xl font-semibold tracking-tight">
            Experimente cada perfil, sem senha.
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-suave">
            Entre como cliente, gerente de filial ou admin da matriz e veja o estoque mudar ao vivo entre as telas.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/login" className="inline-flex items-center gap-2 rounded-full bg-marca px-7 py-3.5 font-semibold text-black">
              Escolher um perfil <ArrowRight className="h-4 w-4" />
            </Link>
            {/* link simples: entra como a Filial Savassi e abre a tela de venda do caixa (sem prefetch, pois abre sessão) */}
            <a href="/caixa" className="vidro rounded-full px-7 py-3.5 font-medium">Abrir o caixa (PDV)</a>
            <Link href="/" className="vidro rounded-full px-7 py-3.5 font-medium">Loja Online</Link>
          </div>
        </section>

        <footer className="flex flex-col items-center justify-between gap-3 py-12 text-xs text-suave sm:flex-row">
          <span>SuaAdega24hrs · projeto de Mateus Garcia Afonso</span>
          <a href="https://github.com/mecamateus/SuaAdega24hrs" className="hover:text-white">github.com/mecamateus/SuaAdega24hrs</a>
        </footer>
      </div>
    </main>
  );
}

function Titulo({ k, t, d }: { k: string; t: string; d: string }) {
  return (
    <div className="max-w-2xl">
      <p className="text-xs font-semibold uppercase tracking-[0.25em] text-marca">{k}</p>
      <h2 className="mt-3 font-display text-4xl font-semibold tracking-tight sm:text-5xl">{t}</h2>
      <p className="mt-3 text-lg text-suave">{d}</p>
    </div>
  );
}
