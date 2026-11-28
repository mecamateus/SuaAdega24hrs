"use server";
import { filialAtual } from "@/lib/catalogo";
import { listarLojas, pedidoPorId, produtosDaLoja } from "@/lib/dados";
import { podeNaLoja, sessaoAtual } from "@/lib/auth";
import * as demo from "@/lib/demo/store";
import { iniciarPagamento, pagamentoSimulado } from "@/lib/pagamentos";
import { supabaseServico, supabaseServidor } from "@/lib/supabase/server";
import { TENANT_SLUG } from "@/lib/supabase/config";
import type { Canal, FormaPagamento, Loja, StatusPagamento, StatusPedido } from "@/lib/tipos";

export interface NovoPedido {
  canal: Extract<Canal, "site" | "app" | "totem" | "pdv" | "balcao">;
  /** PDV/balcão: filial do caixa (conferida contra a sessão). Site/app/totem: ignorado, vale a filial escolhida pelo cliente. */
  loja_slug?: string;
  itens: { produto_id: string; quantidade: number; gelada: boolean }[];
  forma_pagamento: FormaPagamento;
  tipo_entrega: "retirada" | "entrega";
  cliente?: { nome: string; telefone: string };
  endereco?: { logradouro: string; numero: string; complemento?: string; bairro: string; referencia?: string };
  troco_para?: number | null;
  observacao?: string;
}

export type ResultadoPedido = { ok: true; id: string; numero: number; total: number; demo: boolean } | { ok: false; erro: string };

const ONLINE: FormaPagamento[] = ["pix", "credito", "nupay"];
const BALCAO: FormaPagamento[] = ["dinheiro", "pix", "credito", "debito"];

async function lojaDoPedido(p: NovoPedido): Promise<Loja | string> {
  if (p.canal === "pdv" || p.canal === "balcao") {
    const s = await sessaoAtual();
    if (!s) return "Entre com seu usuário para registrar vendas.";
    const loja = (await listarLojas()).find((l) => l.slug === p.loja_slug);
    if (!loja || !podeNaLoja(s, loja.id)) return "Sem permissão nesta filial.";
    return loja;
  }
  return (await filialAtual()).loja;
}

export async function criarPedido(p: NovoPedido): Promise<ResultadoPedido> {
  const online = p.canal === "site" || p.canal === "app";
  if (!p.itens?.length) return { ok: false, erro: "Seu carrinho está vazio." };
  if (!(online ? ONLINE : BALCAO).includes(p.forma_pagamento))
    return { ok: false, erro: online ? "Escolha Pix, cartão de crédito ou NuPay." : "Forma de pagamento inválida." };
  if (p.itens.some((i) => !Number.isInteger(i.quantidade) || i.quantidade <= 0 || i.quantidade > 999)) return { ok: false, erro: "Quantidade inválida." };
  if (p.tipo_entrega === "entrega" && (!p.endereco?.logradouro || !p.endereco.numero || !p.endereco.bairro))
    return { ok: false, erro: "Preencha o endereço de entrega." };
  if (online && (!p.cliente?.nome?.trim() || (p.cliente.telefone ?? "").replace(/\D/g, "").length < 10))
    return { ok: false, erro: "Informe nome e WhatsApp com DDD." };

  const loja = await lojaDoPedido(p);
  if (typeof loja === "string") return { ok: false, erro: loja };
  const sb = await supabaseServidor();

  if (!sb) {
    // Demonstração: mesmas regras do criar_pedido (preço do catálogo, estoque da filial)
    const produtos = await produtosDaLoja(loja.id);
    let subtotal = 0;
    const itens = [];
    for (const i of p.itens) {
      const prod = produtos.find((x) => x.id === i.produto_id);
      if (!prod) return { ok: false, erro: "Produto indisponível." };
      if (prod.estoque < i.quantidade) return { ok: false, erro: `Estoque insuficiente para ${prod.nome} nesta filial` };
      const preco = prod.preco_promocional ?? prod.preco;
      subtotal += preco * i.quantidade;
      itens.push({ produto_id: prod.id, nome: prod.nome, preco_unitario: preco, quantidade: i.quantidade, gelada: i.gelada && prod.vende_gelada });
    }
    const taxa = p.tipo_entrega === "entrega" ? loja.taxa_entrega : 0;
    if (online && subtotal < loja.pedido_minimo) return { ok: false, erro: `Pedido mínimo de R$ ${loja.pedido_minimo.toFixed(2).replace(".", ",")}` };
    const total = Math.round((subtotal + taxa) * 100) / 100;
    try {
      const novo = demo.novoPedido({
        loja_id: loja.id,
        canal: p.canal,
        status: p.canal === "pdv" || p.canal === "balcao" ? "entregue" : "pendente",
        status_pagamento: online ? "aguardando" : "nao_se_aplica",
        forma_pagamento: p.forma_pagamento,
        tipo_entrega: p.tipo_entrega,
        cliente_nome: p.cliente?.nome ?? null,
        cliente_telefone: p.cliente?.telefone ?? null,
        endereco_entrega: p.endereco ?? null,
        troco_para: p.troco_para ?? null,
        subtotal: Math.round(subtotal * 100) / 100,
        taxa_entrega: taxa,
        total,
        observacao: p.observacao?.slice(0, 500) || null,
        pix_copia_cola: null,
        expira_em: online ? new Date(Date.now() + 30 * 60000).toISOString() : null,
        itens,
      });
      if (online) novo.pix_copia_cola = (await iniciarPagamento(novo, loja)).pix_copia_cola;
      return { ok: true, id: novo.id, numero: novo.numero, total, demo: true };
    } catch (e) {
      return { ok: false, erro: (e as Error).message };
    }
  }

  const { data, error } = await sb.rpc("criar_pedido", {
    p_tenant_slug: TENANT_SLUG,
    p_loja_slug: loja.slug,
    p_canal: p.canal,
    p_itens: p.itens,
    p_forma_pagamento: p.forma_pagamento,
    p_tipo_entrega: p.tipo_entrega,
    p_cliente: p.cliente ?? null,
    p_endereco: p.endereco ?? null,
    p_troco_para: p.troco_para ?? null,
    p_observacao: p.observacao?.slice(0, 500) ?? null,
  });
  if (error) return { ok: false, erro: error.message || "Não foi possível concluir o pedido." };
  const r = Array.isArray(data) ? data[0] : data;

  if (online) {
    const pedido = await pedidoPorId(r.pedido_id);
    const svc = supabaseServico();
    if (pedido && svc) {
      const pg = await iniciarPagamento(pedido, loja);
      await svc.from("pedidos").update({ pix_copia_cola: pg.pix_copia_cola, gateway: pg.gateway, gateway_id: pg.gateway_id }).eq("id", pedido.id);
    }
  }
  return { ok: true, id: r.pedido_id, numero: Number(r.numero), total: Number(r.total), demo: false };
}

/** Situação do pedido para a tela do cliente acompanhar (consulta a cada poucos segundos). */
export async function situacaoPedido(id: string): Promise<{ status: StatusPedido; pagamento: StatusPagamento } | null> {
  const p = await pedidoPorId(id);
  return p ? { status: p.status, pagamento: p.status_pagamento } : null;
}

/**
 * Aprovação simulada (demonstração / homologação). Em produção quem confirma é o webhook do gateway
 * (src/app/api/pagamentos/webhook) — por isso só funciona sem gateway real configurado.
 */
export async function simularPagamento(id: string, aprovado: boolean): Promise<{ ok: boolean; erro?: string }> {
  if (!pagamentoSimulado()) return { ok: false, erro: "Pagamento confirmado apenas pelo gateway." };
  const sb = await supabaseServidor();
  if (!sb) {
    try {
      demo.pagar(id, aprovado);
      return { ok: true };
    } catch (e) {
      return { ok: false, erro: (e as Error).message };
    }
  }
  const svc = supabaseServico();
  if (!svc) return { ok: false, erro: "Configure SUPABASE_SERVICE_ROLE_KEY." };
  const { error } = await svc.rpc("registrar_pagamento", { p_pedido: id, p_gateway: "simulado", p_gateway_id: `sim-${id}`, p_aprovado: aprovado });
  return error ? { ok: false, erro: error.message } : { ok: true };
}
