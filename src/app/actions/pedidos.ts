"use server";
import { carregarVitrine } from "@/lib/catalogo";
import { supabaseServidor } from "@/lib/supabase/server";
import { TENANT_SLUG } from "@/lib/supabase/config";
import type { Canal, FormaPagamento } from "@/lib/tipos";

export interface NovoPedido {
  canal: Extract<Canal, "site" | "app" | "totem" | "pdv" | "balcao">;
  itens: { produto_id: string; quantidade: number; gelada: boolean }[];
  forma_pagamento: FormaPagamento;
  tipo_entrega: "retirada" | "entrega";
  cliente?: { nome: string; telefone: string };
  endereco?: { logradouro: string; numero: string; complemento?: string; bairro: string; referencia?: string };
  troco_para?: number | null;
  observacao?: string;
}

export type ResultadoPedido = { ok: true; id: string; numero: number; total: number; demo: boolean } | { ok: false; erro: string };

const PAGAMENTOS: FormaPagamento[] = ["dinheiro", "pix", "credito", "debito"];

export async function criarPedido(p: NovoPedido): Promise<ResultadoPedido> {
  if (!p.itens?.length) return { ok: false, erro: "Seu carrinho está vazio." };
  if (!PAGAMENTOS.includes(p.forma_pagamento)) return { ok: false, erro: "Forma de pagamento inválida." };
  if (p.itens.some((i) => !Number.isInteger(i.quantidade) || i.quantidade <= 0 || i.quantidade > 999))
    return { ok: false, erro: "Quantidade inválida." };
  if (p.tipo_entrega === "entrega" && (!p.endereco?.logradouro || !p.endereco.numero || !p.endereco.bairro))
    return { ok: false, erro: "Preencha o endereço de entrega." };
  if (["site", "app"].includes(p.canal) && (!p.cliente?.nome?.trim() || (p.cliente.telefone ?? "").replace(/\D/g, "").length < 10))
    return { ok: false, erro: "Informe nome e telefone com DDD." };

  const sb = await supabaseServidor();

  if (!sb) {
    // Modo demonstração: confere estoque e calcula com os preços do catálogo, sem gravar nada
    const { produtos, adega } = await carregarVitrine();
    let subtotal = 0;
    for (const i of p.itens) {
      const prod = produtos.find((x) => x.id === i.produto_id);
      if (!prod) return { ok: false, erro: "Produto indisponível." };
      if (prod.estoque < i.quantidade) return { ok: false, erro: `Estoque insuficiente para ${prod.nome}` };
      subtotal += (prod.preco_promocional ?? prod.preco) * i.quantidade;
    }
    const taxa = p.tipo_entrega === "entrega" ? adega.taxa_entrega : 0;
    if (["site", "app"].includes(p.canal) && subtotal < adega.pedido_minimo)
      return { ok: false, erro: `Pedido mínimo de R$ ${adega.pedido_minimo.toFixed(2).replace(".", ",")}` };
    return { ok: true, id: "demo", numero: Math.floor(1000 + Math.random() * 9000), total: Math.round((subtotal + taxa) * 100) / 100, demo: true };
  }

  const { data, error } = await sb.rpc("criar_pedido", {
    p_tenant_slug: TENANT_SLUG,
    p_canal: p.canal,
    p_itens: p.itens,
    p_forma_pagamento: p.forma_pagamento,
    p_tipo_entrega: p.tipo_entrega,
    p_cliente: p.cliente ?? null,
    p_endereco: p.endereco ?? null,
    p_troco_para: p.troco_para ?? null,
    p_observacao: p.observacao?.slice(0, 500) ?? null,
  });

  if (error) return { ok: false, erro: error.message ||"Não foi possível concluir o pedido." };
  const r = Array.isArray(data) ? data[0] : data;
  return { ok: true, id: r.pedido_id, numero: Number(r.numero), total: Number(r.total), demo: false };
}
