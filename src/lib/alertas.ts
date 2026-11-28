import "server-only";
import * as demo from "./demo/store";
import { supabaseServidor } from "./supabase/server";
import { diasAtras, listarCompras, listarLojas, listarSolicitacoes, movimentacoes, produtosDaLoja } from "./dados";
import { reais } from "./formatar";

export type TipoAlerta = "compra" | "perda" | "ajuste" | "saida" | "entrada" | "reposicao";

export interface Alerta {
  id: string;
  quando: string;
  loja: string;
  tipo: TipoAlerta;
  titulo: string;
  detalhe: string;
  href: string;
  grave: boolean;
}

/**
 * Mudanças de estoque que não são venda: compras locais, perdas, ajustes, saídas e reposição.
 * lojaId null = rede toda (matriz); senão só o que afeta aquela filial.
 */
export async function listarAlertas(lojaId: string | null, eu: string | null, dias = 3): Promise<Alerta[]> {
  const minha = (autor: string | null | undefined) => !!eu && autor === eu;
  const desde = diasAtras(dias);
  const lojas = await listarLojas();
  const matriz = lojas.find((l) => l.tipo === "matriz");
  const nomeLoja = (id: string) => lojas.find((l) => l.id === id)?.nome ?? "?";
  const slug = (id: string) => lojas.find((l) => l.id === id)?.slug ?? "";
  const [movs, compras, solicitacoes, catalogo] = await Promise.all([
    movimentacoes(lojaId, 200, { semVendas: true, desdeDias: dias }),
    listarCompras({ lojaId: lojaId ?? undefined, desdeDias: dias }),
    listarSolicitacoes({ lojaId: lojaId ?? undefined }),
    matriz ? produtosDaLoja(matriz.id, true) : Promise.resolve([]),
  ]);
  const produto = new Map(catalogo.map((p) => [p.id, p.nome]));
  const naMatriz = !lojaId;
  const destino = (tipo: string, loja: string) =>
    naMatriz ? `/matriz/atividade?filial=${slug(loja)}${tipo ? `&tipo=${tipo}` : ""}` : tipo === "compras" ? "/admin/compras" : tipo === "reposicao" ? "/admin/reposicao" : "/admin/estoque";

  const out: Alerta[] = [];
  for (const c of compras) {
    if (minha(c.autor)) continue;
    const novos = c.itens.filter((i) => i.produto_novo).length;
    out.push({
      id: `c-${c.id}`,
      quando: c.created_at,
      loja: nomeLoja(c.loja_id),
      tipo: "compra",
      titulo: `Compra local · ${c.fornecedor}`,
      detalhe: `${c.itens.reduce((t, i) => t + i.quantidade, 0)} un. · ${reais(c.valor_total)}${novos ? ` · ${novos} produto(s) novo(s)` : ""} · nota anexada`,
      href: destino("compras", c.loja_id),
      grave: novos > 0,
    });
  }
  for (const m of movs) {
    if (m.compra_id || !["perda", "ajuste", "saida", "entrada"].includes(m.tipo) || minha(m.autor)) continue;
    const rotulo: Record<string, string> = { perda: "Perda", ajuste: "Ajuste de inventário", saida: "Saída avulsa", entrada: "Entrada" };
    out.push({
      id: `m-${m.id}`,
      quando: m.created_at,
      loja: nomeLoja(m.loja_id),
      tipo: m.tipo as TipoAlerta,
      titulo: `${rotulo[m.tipo]} · ${m.quantidade > 0 ? "+" : ""}${m.quantidade} ${produto.get(m.produto_id) ?? ""}`,
      detalhe: `${m.observacao ? `“${m.observacao}” · ` : ""}saldo ficou ${m.saldo_apos}`,
      href: destino("perdas", m.loja_id),
      grave: m.tipo === "perda" || (m.tipo === "ajuste" && m.quantidade < 0),
    });
  }
  for (const s of solicitacoes) {
    const un = s.itens.reduce((t, i) => t + (i.enviada ?? i.quantidade), 0);
    const ev = (quando: string | null, sufixo: string, titulo: string, grave = false, autor?: string | null) =>
      quando &&
      !minha(autor) &&
      quando >= desde &&
      out.push({ id: `s-${s.id}-${sufixo}`, quando, loja: nomeLoja(s.loja_id), tipo: "reposicao", titulo, detalhe: `${s.itens.length} produtos · ${un} un.`, href: destino("reposicao", s.loja_id), grave });
    ev(s.created_at, "p", `Reposição #${s.numero} pedida à matriz`, naMatriz && s.status === "pendente", s.autores?.pedido);
    ev(s.enviada_em, "e", `Reposição #${s.numero} enviada pela matriz`, !naMatriz && s.status === "enviada", s.autores?.envio);
    ev(s.recebida_em, "r", `Reposição #${s.numero} recebida na filial`, false, s.autores?.recebimento);
    if (s.status === "recusada" || s.status === "cancelada") ev(s.created_at, "x", `Reposição #${s.numero} ${s.status}`);
  }
  return out.sort((a, b) => b.quando.localeCompare(a.quando));
}

/** Até quando este usuário já viu os alertas deste painel (salvo no usuário, não no navegador) */
export async function vistoEm(escopo: string, autor: string): Promise<string> {
  const sb = await supabaseServidor();
  if (!sb) return demo.banco().vistos.get(`${autor}|${escopo}`) ?? diasAtras(1);
  const { data } = await sb.from("alertas_vistos").select("visto_em").eq("escopo", escopo).maybeSingle();
  return data?.visto_em ?? diasAtras(1);
}
