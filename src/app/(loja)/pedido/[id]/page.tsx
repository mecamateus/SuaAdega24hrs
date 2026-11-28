import { headers } from "next/headers";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { listarLojas, pedidoPorId } from "@/lib/dados";
import { pagamentoSimulado } from "@/lib/pagamentos";
import { reais } from "@/lib/formatar";
import type { Loja, Pedido } from "@/lib/tipos";
import { TelaPedido } from "./tela";

export const metadata = { title: "Seu pedido" };
export const dynamic = "force-dynamic";

function mensagemWhatsApp(p: Pedido, loja: Loja, link: string) {
  const linhas = [
    `Olá, ${loja.nome}! 🍻`,
    `*Pedido #${p.numero}* — pagamento aprovado (${p.forma_pagamento === "pix" ? "Pix" : p.forma_pagamento === "nupay" ? "NuPay" : "cartão"}) ✅`,
    `Status: *em preparação*`,
    "",
    ...p.itens.map((i) => `• ${i.quantidade}× ${i.nome}${i.gelada ? " (gelada)" : ""}${i.promocao_id ? " (promoção)" : ""} — ${reais(i.preco_unitario * i.quantidade)}`),
    "",
    `Subtotal: ${reais(p.subtotal)}`,
    ...(p.taxa_entrega ? [`Entrega: ${reais(p.taxa_entrega)}`] : []),
    `*Total: ${reais(p.total)}*`,
    "",
    p.tipo_entrega === "entrega" && p.endereco_entrega
      ? `🛵 Entregar em: ${p.endereco_entrega.logradouro}, ${p.endereco_entrega.numero}${p.endereco_entrega.complemento ? ` (${p.endereco_entrega.complemento})` : ""} — ${p.endereco_entrega.bairro}${p.endereco_entrega.referencia ? ` · ref.: ${p.endereco_entrega.referencia}` : ""}`
      : "🏪 Vou retirar na loja",
    `Cliente: ${p.cliente_nome ?? ""} · ${p.cliente_telefone ?? ""}`,
    ...(p.observacao ? [`Obs.: ${p.observacao}`] : []),
    "",
    `Acompanhar: ${link}`,
  ];
  return linhas.join("\n");
}

export default async function PedidoPage(props: PageProps<"/pedido/[id]">) {
  const { id } = await props.params;
  const pedido = await pedidoPorId(id);
  if (!pedido) notFound();
  const loja = (await listarLojas()).find((l) => l.id === pedido.loja_id);
  if (!loja) notFound();

  const h = await headers();
  const origem = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;
  const qr = pedido.pix_copia_cola ? await QRCode.toDataURL(pedido.pix_copia_cola, { margin: 1, width: 560, color: { dark: "#0a0908", light: "#ffffff" } }) : null;
  const whatsapp = loja.whatsapp ? `https://wa.me/${loja.whatsapp}?text=${encodeURIComponent(mensagemWhatsApp(pedido, loja, `${origem}/pedido/${pedido.id}`))}` : null;

  return <TelaPedido pedido={pedido} lojaNome={loja.nome} qr={qr} whatsapp={whatsapp} simulado={pagamentoSimulado()} />;
}
