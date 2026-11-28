import Link from "next/link";
import type { ReactNode } from "react";
import { AlertTriangle, ArrowDownToLine, ArrowUpFromLine, PackagePlus, Receipt, SlidersHorizontal, Truck } from "lucide-react";
import { exigirMatriz } from "@/lib/auth";
import { diasAtras, listarCompras, listarLojas, listarSolicitacoes, movimentacoes, produtosDaLoja } from "@/lib/dados";
import { reais } from "@/lib/formatar";
import { ROTULO_SOLICITACAO } from "@/lib/tipos";
import { AutoAtualizar } from "@/components/painel/auto-atualizar";
import { CartaoCompra } from "@/components/painel/compra-cartao";
import { Indicador, Painel, Selo, Titulo, dataHora } from "@/components/painel/ui";

export const metadata = { title: "Atividade das filiais" };

const FILTROS = [
  { v: "", rotulo: "Tudo" },
  { v: "compras", rotulo: "Compras locais" },
  { v: "perdas", rotulo: "Perdas e ajustes" },
  { v: "reposicao", rotulo: "Reposição" },
];

interface Evento {
  quando: string;
  loja: string;
  tipo: string;
  icone: ReactNode;
  cor: string;
  titulo: ReactNode;
  detalhe?: ReactNode;
}

export default async function AtividadeRede(props: PageProps<"/matriz/atividade">) {
  await exigirMatriz();
  const sp = await props.searchParams;
  const filtro = typeof sp.tipo === "string" ? sp.tipo : "";
  const lojas = await listarLojas();
  const filiais = lojas.filter((l) => l.tipo === "filial");
  const loja = filiais.find((l) => l.slug === sp.filial);
  const matriz = lojas.find((l) => l.tipo === "matriz")!;
  const [compras, movs, solicitacoes, catalogo] = await Promise.all([
    listarCompras({ lojaId: loja?.id, desdeDias: 30 }),
    movimentacoes(loja?.id ?? null, 400, { semVendas: true, desdeDias: 30 }),
    listarSolicitacoes({ lojaId: loja?.id }),
    produtosDaLoja(matriz.id, true),
  ]);
  const nomeLoja = (id: string) => lojas.find((l) => l.id === id)?.nome ?? "?";
  const nomeProduto = new Map(catalogo.map((p) => [p.id, p.nome]));
  const custo = new Map(catalogo.map((p) => [p.id, p.preco_promocional ?? p.preco]));
  const exclusivos = new Set(catalogo.filter((p) => p.loja_exclusiva_id).map((p) => p.id));

  // resumo 7 dias
  const semana = diasAtras(7);
  const compras7 = compras.filter((c) => c.created_at >= semana);
  const perdas7 = movs.filter((m) => m.created_at >= semana && m.tipo === "perda");
  const ajustes7 = movs.filter((m) => m.created_at >= semana && (m.tipo === "ajuste" || m.tipo === "saida"));
  const novos7 = compras7.flatMap((c) => c.itens.filter((i) => i.produto_novo));

  // linha do tempo
  const eventos: Evento[] = [];
  if (!filtro || filtro === "perdas")
    for (const m of movs) {
      if (m.compra_id || m.tipo === "transferencia" || m.tipo === "estorno" || m.tipo === "venda") continue;
      if (filtro === "perdas" && m.tipo === "entrada") continue;
      const icones: Record<string, [ReactNode, string, string]> = {
        perda: [<AlertTriangle key="i" />, "text-red-300 bg-red-500/10", "Perda"],
        saida: [<ArrowUpFromLine key="i" />, "text-orange-300 bg-orange-400/10", "Saída avulsa"],
        ajuste: [<SlidersHorizontal key="i" />, "text-amber-300 bg-amber-400/10", "Ajuste de inventário"],
        entrada: [<ArrowDownToLine key="i" />, "text-emerald-300 bg-emerald-400/10", "Entrada"],
      };
      const [icone, cor, rotulo] = icones[m.tipo] ?? icones.ajuste;
      eventos.push({
        quando: m.created_at,
        loja: nomeLoja(m.loja_id),
        tipo: m.tipo,
        icone,
        cor,
        titulo: (
          <>
            {rotulo}: <span className={m.quantidade < 0 ? "text-red-300" : "text-emerald-300"}>{m.quantidade > 0 ? `+${m.quantidade}` : m.quantidade}</span> {nomeProduto.get(m.produto_id) ?? m.produto_id}
          </>
        ),
        detalhe: (
          <>
            {m.observacao ? `“${m.observacao}”` : "sem motivo"} · saldo ficou {m.saldo_apos}
            {m.tipo === "perda" && custo.has(m.produto_id) && ` · ${reais(Math.abs(m.quantidade) * custo.get(m.produto_id)!)} a preço de venda`}
          </>
        ),
      });
    }
  if (!filtro || filtro === "reposicao")
    for (const s of solicitacoes) {
      const un = s.itens.reduce((t, i) => t + (i.enviada ?? i.quantidade), 0);
      eventos.push({
        quando: s.recebida_em ?? s.enviada_em ?? s.created_at,
        loja: nomeLoja(s.loja_id),
        tipo: "reposicao",
        icone: <Truck />,
        cor: "text-sky-300 bg-sky-400/10",
        titulo: (
          <>
            Reposição #{s.numero} · {s.itens.length} produtos, {un} un. <Selo tipo={s.status}>{ROTULO_SOLICITACAO[s.status]}</Selo>
          </>
        ),
        detalhe: s.observacao ? `“${s.observacao}”` : undefined,
      });
    }
  eventos.sort((a, b) => b.quando.localeCompare(a.quando));

  const link = (d: { tipo?: string; filial?: string }) => {
    const q = new URLSearchParams();
    const t = d.tipo ?? filtro;
    const f = d.filial ?? loja?.slug ?? "";
    if (t) q.set("tipo", t);
    if (f) q.set("filial", f);
    return `/matriz/atividade${q.size ? "?" + q : ""}`;
  };
  const mostrarCompras = !filtro || filtro === "compras";

  return (
    <div className="space-y-6">
      <Titulo sub="Tudo que entra e sai do estoque das filiais fora das vendas — últimos 30 dias" acao={<AutoAtualizar tabelas={["compras", "solicitacoes_estoque"]} />}>
        Atividade das filiais
      </Titulo>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Indicador rotulo="Compras locais · 7 dias" valor={reais(compras7.reduce((t, c) => t + c.valor_total, 0))} detalhe={`${compras7.length} notas anexadas`} href={link({ tipo: "compras" })} />
        <Indicador rotulo="Produtos novos · 7 dias" valor={String(novos7.length)} detalhe={novos7.slice(0, 2).map((i) => i.nome).join(", ") || "nenhum"} href={link({ tipo: "compras" })} />
        <Indicador rotulo="Perdas · 7 dias" valor={`${perdas7.reduce((t, m) => t - m.quantidade, 0)} un.`} detalhe={reais(perdas7.reduce((t, m) => t + Math.abs(m.quantidade) * (custo.get(m.produto_id) ?? 0), 0)) + " a preço de venda"} href={link({ tipo: "perdas" })} />
        <Indicador rotulo="Ajustes e saídas · 7 dias" valor={String(ajustes7.length)} detalhe={`${ajustes7.reduce((t, m) => t + m.quantidade, 0)} un. no saldo`} href={link({ tipo: "perdas" })} />
      </div>

      <div className="flex flex-wrap gap-2">
        <div className="scroll-x flex gap-1 overflow-x-auto rounded-full bg-white/[0.05] p-1 text-sm">
          <Link href={link({ filial: "" })} className={`whitespace-nowrap rounded-full px-3 py-1 ${!loja ? "bg-white/10" : "text-suave"}`}>Todas as filiais</Link>
          {filiais.map((f) => (
            <Link key={f.id} href={link({ filial: f.slug })} className={`whitespace-nowrap rounded-full px-3 py-1 ${loja?.id === f.id ? "bg-white/10" : "text-suave"}`}>
              {f.nome.replace("Filial ", "")}
            </Link>
          ))}
        </div>
        <div className="scroll-x flex gap-1 overflow-x-auto rounded-full bg-white/[0.05] p-1 text-sm">
          {FILTROS.map((f) => (
            <Link key={f.v} href={link({ tipo: f.v })} className={`whitespace-nowrap rounded-full px-3 py-1 ${filtro === f.v ? "bg-marca text-black" : "text-suave"}`}>
              {f.rotulo}
            </Link>
          ))}
        </div>
      </div>

      <div className={`grid gap-6 ${mostrarCompras && filtro !== "compras" ? "xl:grid-cols-[1fr_1fr]" : ""}`}>
        {mostrarCompras && (
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
              <Receipt className="h-5 w-5 text-marca" /> Compras locais com nota
            </h2>
            {compras.length === 0 && <p className="vidro-leve rounded-2xl p-4 text-sm text-suave">Nenhuma compra local no período.</p>}
            <div className={filtro === "compras" ? "grid gap-3 lg:grid-cols-2 2xl:grid-cols-3" : "space-y-3"}>
              {compras.map((c) => (
                <CartaoCompra key={c.id} c={c} loja={nomeLoja(c.loja_id)} exclusivos={exclusivos} />
              ))}
            </div>
          </section>
        )}
        {filtro !== "compras" && (
          <Painel titulo="Linha do tempo">
            {eventos.length === 0 && <p className="text-sm text-suave">Nada no período.</p>}
            <ol className="space-y-3">
              {eventos.slice(0, 150).map((e, i) => (
                <li key={i} className="flex gap-3">
                  <span className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-xl [&>svg]:h-4 [&>svg]:w-4 ${e.cor}`}>{e.icone}</span>
                  <div className="min-w-0 flex-1 text-sm">
                    <div>{e.titulo}</div>
                    <div className="text-xs text-suave">
                      {e.loja} · {dataHora(e.quando)}
                      {e.detalhe && <> · {e.detalhe}</>}
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          </Painel>
        )}
      </div>
      {!loja && (
        <p className="flex items-center gap-2 text-xs text-suave">
          <PackagePlus className="h-4 w-4" /> Produtos cadastrados por uma filial aparecem só na loja online dela e ficam marcados como “local” no estoque da rede.
        </p>
      )}
    </div>
  );
}
