import type { ItemCarrinho } from "./tipos";

/** Regras puras do carrinho (testadas em tests/carrinho.test.ts). */
export function adicionarItem(itens: ItemCarrinho[], novo: ItemCarrinho): ItemCarrinho[] {
  const i = itens.findIndex((x) => x.produto_id === novo.produto_id && x.gelada === novo.gelada);
  if (i < 0) return [...itens, novo];
  return itens.map((x, k) => (k === i ? { ...x, quantidade: Math.min(999, x.quantidade + novo.quantidade), preco: novo.preco } : x));
}

export function alterarQuantidade(itens: ItemCarrinho[], produtoId: string, gelada: boolean, quantidade: number): ItemCarrinho[] {
  if (quantidade <= 0) return itens.filter((x) => !(x.produto_id === produtoId && x.gelada === gelada));
  return itens.map((x) => (x.produto_id === produtoId && x.gelada === gelada ? { ...x, quantidade: Math.min(999, quantidade) } : x));
}

export const subtotal = (itens: ItemCarrinho[]) => Math.round(itens.reduce((t, i) => t + i.preco * i.quantidade, 0) * 100) / 100;

export const totalItens = (itens: ItemCarrinho[]) => itens.reduce((t, i) => t + i.quantidade, 0);

export function resumoPedido(itens: ItemCarrinho[], taxaEntrega: number, entrega: boolean, pedidoMinimo: number) {
  const sub = subtotal(itens);
  const taxa = entrega ? taxaEntrega : 0;
  return { subtotal: sub, taxa, total: Math.round((sub + taxa) * 100) / 100, faltaParaMinimo: Math.max(0, Math.round((pedidoMinimo - sub) * 100) / 100) };
}
