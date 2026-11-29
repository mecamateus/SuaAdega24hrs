import type { Loja, Pedido } from "./tipos";

const diaSP = (iso: string) => new Date(iso).toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
const horaSP = (iso: string) => Number(new Date(iso).toLocaleString("en-US", { timeZone: "America/Sao_Paulo", hour: "2-digit", hour12: false })) % 24;

export const PERIODOS = [7, 30, 90] as const;
export type Periodo = (typeof PERIODOS)[number];
export const periodoDe = (v: unknown): Periodo => (PERIODOS.includes(Number(v) as Periodo) ? (Number(v) as Periodo) : 7);

/** Relatório de vendas a partir dos pedidos já filtrados por loja e período. Só conta pedido pago e não cancelado. */
export function montarRelatorio(pedidos: Pedido[], periodo: Periodo, lojas: Loja[] = []) {
  const validos = pedidos.filter((p) => p.status !== "cancelado" && ["pago", "nao_se_aplica"].includes(p.status_pagamento));
  const faturamento = validos.reduce((s, p) => s + p.total, 0);
  const itensVendidos = validos.reduce((s, p) => s + p.itens.reduce((a, i) => a + i.quantidade, 0), 0);

  const dias: { dia: string; total: number; pedidos: number }[] = [];
  for (let d = periodo - 1; d >= 0; d--) {
    const dia = diaSP(new Date(Date.now() - d * 86400000).toISOString());
    const l = validos.filter((p) => diaSP(p.created_at) === dia);
    dias.push({ dia, total: l.reduce((s, p) => s + p.total, 0), pedidos: l.length });
  }

  const produtos = new Map<string, { nome: string; quantidade: number; receita: number; promo: number }>();
  for (const p of validos)
    for (const i of p.itens) {
      const r = produtos.get(i.produto_id) ?? { nome: i.nome, quantidade: 0, receita: 0, promo: 0 };
      r.quantidade += i.quantidade;
      r.receita += i.quantidade * i.preco_unitario;
      if (i.promocao_id) r.promo += i.quantidade;
      produtos.set(i.produto_id, r);
    }
  const ranking = [...produtos.values()].sort((a, b) => b.receita - a.receita);

  const agrupar = <K extends string>(chave: (p: Pedido) => K) => {
    const m = new Map<K, { total: number; pedidos: number }>();
    for (const p of validos) {
      const r = m.get(chave(p)) ?? { total: 0, pedidos: 0 };
      r.total += p.total;
      r.pedidos += 1;
      m.set(chave(p), r);
    }
    return [...m.entries()].map(([k, v]) => ({ chave: k, ...v })).sort((a, b) => b.total - a.total);
  };

  const horas = Array.from({ length: 24 }, (_, h) => ({ hora: h, pedidos: 0 }));
  for (const p of validos) horas[horaSP(p.created_at)].pedidos += 1;

  const porLoja = lojas
    .filter((l) => l.tipo === "filial")
    .map((l) => {
      const l2 = validos.filter((p) => p.loja_id === l.id);
      const total = l2.reduce((s, p) => s + p.total, 0);
      return { loja: l, total, pedidos: l2.length, ticket: l2.length ? total / l2.length : 0 };
    })
    .sort((a, b) => b.total - a.total);

  return {
    faturamento,
    pedidos: validos.length,
    ticket: validos.length ? faturamento / validos.length : 0,
    itensVendidos,
    dias,
    ranking,
    pagamentos: agrupar((p) => p.forma_pagamento),
    canais: agrupar((p) => p.canal),
    entrega: agrupar((p) => p.tipo_entrega),
    horas,
    porLoja,
    promoUnidades: ranking.reduce((s, r) => s + r.promo, 0),
  };
}

export type Relatorio = ReturnType<typeof montarRelatorio>;
