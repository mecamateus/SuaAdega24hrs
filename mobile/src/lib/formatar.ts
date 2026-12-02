import type { StatusPagamento, StatusPedido } from "./tipos";

const BRL = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
export const reais = (v: number) => BRL.format(v);

export const volume = (ml: number | null) => (ml == null ? null : ml >= 1000 ? `${(ml / 1000).toLocaleString("pt-BR")} L` : `${ml} ml`);

export const precoFinal = (p: { preco: number; preco_promocional: number | null }) => p.preco_promocional ?? p.preco;

export const somenteDigitos = (s: string) => s.replace(/\D/g, "");

/** (31) 99999-9999 enquanto digita */
export function mascaraTelefone(s: string) {
  const d = somenteDigitos(s).slice(0, 11);
  if (d.length <= 2) return d.length ? `(${d}` : "";
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

export const telefoneValido = (s: string) => somenteDigitos(s).length >= 10;

export const STATUS_PEDIDO: Record<StatusPedido, string> = {
  pendente: "Recebido",
  confirmado: "Confirmado",
  em_preparo: "Em preparo",
  pronto: "Pronto",
  em_rota: "Saiu para entrega",
  entregue: "Entregue",
  cancelado: "Cancelado",
};

export const STATUS_PAGAMENTO: Record<StatusPagamento, string> = {
  nao_se_aplica: "—",
  aguardando: "Aguardando pagamento",
  pago: "Pago",
  recusado: "Recusado",
  expirado: "Expirado",
  estornado: "Estornado",
};

/** Próximo status ao avançar um pedido no painel (mesma regra do site). */
export function proximoStatus(atual: StatusPedido, tipo: "retirada" | "entrega"): StatusPedido | null {
  const mapa: Partial<Record<StatusPedido, StatusPedido>> = { pendente: "confirmado", confirmado: "em_preparo", em_preparo: "pronto", em_rota: "entregue" };
  if (atual === "pronto") return tipo === "retirada" ? "entregue" : "em_rota";
  return mapa[atual] ?? null;
}

export const dataHora = (iso: string) =>
  new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
