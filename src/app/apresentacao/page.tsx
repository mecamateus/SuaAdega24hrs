import Link from "next/link";

export const metadata = { title: "Apresentação do projeto" };

const STACK = [
  ["Next.js 16 + React 19", "App Router, Server Components e Server Actions: telas renderizadas no servidor, sem API intermediária."],
  ["TypeScript", "Tipagem de ponta a ponta, do banco às telas."],
  ["Tailwind CSS 4", "Interface glass, responsiva, do celular ao desktop."],
  ["Supabase (Postgres)", "Banco relacional, autenticação, Storage de fotos e notas fiscais, Realtime."],
  ["Row Level Security", "Cada filial só enxerga e altera os próprios dados, garantido dentro do banco."],
  ["Vercel", "Deploy automático a cada push, CDN global, preview por branch."],
  ["Docker", "Imagem standalone + docker-compose para hospedar na infraestrutura da empresa."],
  ["PWA", "App do cliente instalável no celular, a partir da mesma base de código."],
];

const FUNCOES = [
  "Loja online por filial com carrinho separado",
  "Pix, cartão e NuPay (simulados) + pedido no WhatsApp",
  "Painel da filial: pedidos, estoque, caixa, equipe",
  "Painel da matriz: visão da rede, catálogo, filiais",
  "Reposição filial → matriz com rastreio",
  "Compras locais com nota fiscal obrigatória",
  "Promoções por lote de unidades e prazo",
  "Alertas de estoque em tempo real",
];

const PILARES = [
  {
    t: "Escalabilidade",
    i: [
      "Multiempresa e multifilial no mesmo banco (tenant + loja).",
      "Servidor sem estado: escala horizontal no Vercel ou em containers.",
      "Nova filial = um cadastro; loja online nasce em /f/<filial>.",
      "Postgres gerenciado com índices por filial e data.",
    ],
  },
  {
    t: "Confiabilidade",
    i: [
      "Regras críticas em funções SQL transacionais: venda, estoque, reposição, promoção.",
      "Estoque travado na linha: duas vendas simultâneas não passam do saldo.",
      "Preço sempre vem do banco, nunca do navegador.",
      "Histórico de toda movimentação; pagamento não pago devolve estoque sozinho.",
    ],
  },
  {
    t: "Construção",
    i: [
      "Partiu da especificação acadêmica Sua Adega (PUC Minas) e foi reescrito como produto.",
      "8 migrações SQL versionadas, seed de 150 produtos e dados de apresentação recriáveis.",
      "Duas variantes do mesmo código: site da empresa e app do cliente.",
      "Testes de fluxo ponta a ponta com navegador automatizado a cada entrega.",
    ],
  },
];

export default function Apresentacao() {
  return (
    <main className="relative min-h-dvh overflow-hidden">
      <div className="ambiente" aria-hidden>
        <span />
      </div>
      <div className="mx-auto max-w-6xl px-6 py-16">
        <header className="text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icons/logo-24h.svg" alt="" className="mx-auto h-20 w-20 rounded-3xl" />
          <p className="mt-6 text-xs font-medium uppercase tracking-[0.3em] text-marca">Apresentação do projeto</p>
          <h1 className="mt-3 font-display text-5xl font-semibold tracking-tight sm:text-6xl">SuaAdega24hrs</h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-suave">
            Plataforma de vendas e gestão para redes de adegas 24 horas: matriz, filiais, loja online, caixa e estoque num só sistema.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/" className="rounded-full bg-marca px-6 py-3 font-semibold text-black">Loja online</Link>
            <Link href="/login" className="vidro rounded-full px-6 py-3 font-medium">Área da empresa</Link>
            <a href="https://suaadega24hrs-app.vercel.app" className="vidro rounded-full px-6 py-3 font-medium">App do cliente</a>
          </div>
        </header>

        <section className="mt-20 grid gap-6 lg:grid-cols-[1.2fr_1fr]">
          <div className="vidro rounded-[2rem] p-7">
            <h2 className="font-display text-2xl font-semibold">Tecnologias</h2>
            <dl className="mt-5 grid gap-4 sm:grid-cols-2">
              {STACK.map(([n, d]) => (
                <div key={n}>
                  <dt className="font-medium text-marca">{n}</dt>
                  <dd className="mt-1 text-sm text-suave">{d}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="vidro rounded-[2rem] p-7">
            <h2 className="font-display text-2xl font-semibold">O que o sistema faz</h2>
            <ul className="mt-5 space-y-2.5 text-sm">
              {FUNCOES.map((f) => (
                <li key={f} className="flex gap-2">
                  <span className="text-marca">●</span> {f}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="mt-6 grid gap-6 md:grid-cols-3">
          {PILARES.map((p) => (
            <div key={p.t} className="vidro rounded-[2rem] p-7">
              <h2 className="font-display text-xl font-semibold">{p.t}</h2>
              <ul className="mt-4 space-y-2.5 text-sm text-white/80">
                {p.i.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </div>
          ))}
        </section>

        <section className="vidro mt-6 rounded-[2rem] p-7">
          <h2 className="font-display text-2xl font-semibold">Arquitetura</h2>
          <div className="mt-5 grid gap-3 text-center text-sm sm:grid-cols-4">
            {[
              ["Cliente", "Site e app (PWA)"],
              ["Next.js", "Server Actions + RSC no Vercel ou Docker"],
              ["Supabase", "Postgres + RLS + funções SQL"],
              ["Serviços", "Storage, Realtime, pg_cron"],
            ].map(([a, b], i) => (
              <div key={a} className="relative rounded-2xl bg-white/[0.04] p-4">
                <div className="font-medium">{a}</div>
                <div className="mt-1 text-xs text-suave">{b}</div>
                {i < 3 && <span className="absolute -right-3 top-1/2 hidden -translate-y-1/2 text-marca sm:block">→</span>}
              </div>
            ))}
          </div>
        </section>

        <footer className="mt-16 text-center text-xs text-suave">
          Projeto de Mateus Garcia · <a href="https://github.com/mecamateus/SuaAdega24hrs" className="underline">github.com/mecamateus/SuaAdega24hrs</a>
        </footer>
      </div>
    </main>
  );
}
