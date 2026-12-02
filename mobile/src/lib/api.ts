import { SITE_URL } from "./config";
import type { FormaPagamento, SituacaoPedido } from "./tipos";

/**
 * Rotas do servidor feitas para o app (BFF em src/app/api/app do site).
 * Usadas só no que exige a chave de servidor; o resto vai direto na API REST do Supabase.
 */
async function chamar<T>(caminho: string, init?: RequestInit): Promise<T> {
  let r: Response;
  try {
    r = await fetch(`${SITE_URL}${caminho}`, {
      ...init,
      headers: { "content-type": "application/json", accept: "application/json", ...(init?.headers ?? {}) },
    });
  } catch {
    throw new Error("Sem conexão com a internet.");
  }
  const corpo = await r.json().catch(() => null);
  if (!r.ok) throw new Error((corpo as { erro?: string } | null)?.erro ?? `Erro ${r.status}`);
  return corpo as T;
}

export interface NovoPedidoApp {
  loja_slug: string;
  itens: { produto_id: string; quantidade: number; gelada: boolean }[];
  forma_pagamento: Extract<FormaPagamento, "pix" | "credito" | "nupay">;
  tipo_entrega: "retirada" | "entrega";
  cliente: { nome: string; telefone: string };
  endereco?: { logradouro: string; numero: string; complemento?: string; bairro: string; referencia?: string };
  observacao?: string;
}

export const api = {
  criarPedido: (p: NovoPedidoApp) =>
    chamar<{ id: string; numero: number; total: number; pix_copia_cola: string | null; expira_em: string | null }>("/api/app/pedidos", {
      method: "POST",
      body: JSON.stringify(p),
    }),
  situacao: (id: string) => chamar<SituacaoPedido>(`/api/app/pedidos/${id}`),
  pagarDemonstracao: (id: string) => chamar<{ ok: boolean }>(`/api/app/pedidos/${id}/pagar`, { method: "POST" }),
  sessaoDemo: (perfil: string) =>
    chamar<{ access_token: string; refresh_token: string }>("/api/app/sessao-demo", { method: "POST", body: JSON.stringify({ perfil }) }),
};
