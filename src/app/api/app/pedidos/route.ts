import { listarLojas, pedidoPorId } from "@/lib/dados";
import { iniciarPagamento } from "@/lib/pagamentos";
import { supabaseServico } from "@/lib/supabase/server";
import { supabaseConfigurado, TENANT_SLUG } from "@/lib/supabase/config";
import { erro, json, limitar, supabaseAnonimo } from "@/lib/app-movel";

type Corpo = {
  loja_slug?: string;
  itens?: { produto_id: string; quantidade: number; gelada?: boolean }[];
  forma_pagamento?: string;
  tipo_entrega?: "retirada" | "entrega";
  cliente?: { nome?: string; telefone?: string };
  endereco?: { logradouro?: string; numero?: string; complemento?: string; bairro?: string; referencia?: string };
  observacao?: string;
};

/** POST /api/app/pedidos — pedido do aplicativo (canal "app"), com o Pix já gerado. */
export async function POST(req: Request) {
  if (!supabaseConfigurado()) return erro("Servidor sem banco configurado", 503);
  if (limitar(req, "pedido", 20, 10 * 60_000)) return erro("Muitos pedidos em pouco tempo. Tente de novo em alguns minutos.", 429);
  const p = (await req.json().catch(() => null)) as Corpo | null;
  if (!p) return erro("Corpo inválido");
  if (!p.itens?.length) return erro("Seu carrinho está vazio.");
  if (p.itens.some((i) => !Number.isInteger(i.quantidade) || i.quantidade <= 0 || i.quantidade > 999)) return erro("Quantidade inválida.");
  if (!["pix", "credito", "nupay"].includes(p.forma_pagamento ?? "")) return erro("Escolha Pix, cartão de crédito ou NuPay.");
  const tipo = p.tipo_entrega === "entrega" ? "entrega" : "retirada";
  if (tipo === "entrega" && (!p.endereco?.logradouro || !p.endereco.numero || !p.endereco.bairro)) return erro("Preencha o endereço de entrega.");
  const nome = p.cliente?.nome?.trim() ?? "";
  const telefone = (p.cliente?.telefone ?? "").replace(/\D/g, "");
  if (!nome || telefone.length < 10) return erro("Informe nome e WhatsApp com DDD.");

  const loja = (await listarLojas()).find((l) => l.slug === p.loja_slug && l.tipo === "filial" && l.ativo);
  if (!loja) return erro("Filial não encontrada.");

  const { data, error } = await supabaseAnonimo().rpc("criar_pedido", {
    p_tenant_slug: TENANT_SLUG,
    p_loja_slug: loja.slug,
    p_canal: "app",
    p_itens: p.itens.map((i) => ({ produto_id: i.produto_id, quantidade: i.quantidade, gelada: !!i.gelada })),
    p_forma_pagamento: p.forma_pagamento,
    p_tipo_entrega: tipo,
    p_cliente: { nome: nome.slice(0, 80), telefone },
    p_endereco: tipo === "entrega" ? p.endereco : null,
    p_troco_para: null,
    p_observacao: p.observacao?.slice(0, 500) || null,
  });
  if (error) return erro(error.message || "Não foi possível concluir o pedido.", 422);
  const r = Array.isArray(data) ? data[0] : data;

  const pedido = await pedidoPorId(r.pedido_id);
  const svc = supabaseServico();
  let pix: string | null = null;
  if (pedido && svc) {
    const pg = await iniciarPagamento(pedido, loja);
    pix = pg.pix_copia_cola;
    await svc.from("pedidos").update({ pix_copia_cola: pg.pix_copia_cola, gateway: pg.gateway, gateway_id: pg.gateway_id }).eq("id", pedido.id);
  }
  return json({ id: r.pedido_id, numero: Number(r.numero), total: Number(r.total), pix_copia_cola: pix, expira_em: pedido?.expira_em ?? null }, 201);
}
