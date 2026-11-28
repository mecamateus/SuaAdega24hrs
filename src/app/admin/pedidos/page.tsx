import { exigirPainelFilial } from "@/lib/auth";
import { listarLojas, listarPedidos } from "@/lib/dados";
import { AutoAtualizar } from "@/components/painel/auto-atualizar";
import { CartaoPedido } from "@/components/painel/pedido";
import { Titulo } from "@/components/painel/ui";

export const metadata = { title: "Pedidos da filial" };

export default async function PedidosFilial() {
  const { loja } = await exigirPainelFilial(await listarLojas(), "/admin/pedidos");
  const pedidos = await listarPedidos({ lojaId: loja.id, desdeDias: 1 });
  const abertos = pedidos.filter((p) => !["entregue", "cancelado"].includes(p.status));
  const colunas = [
    { titulo: "Aguardando pagamento", lista: abertos.filter((p) => p.status_pagamento === "aguardando") },
    { titulo: "Novos e em separação", lista: abertos.filter((p) => p.status_pagamento !== "aguardando" && ["pendente", "confirmado", "em_preparo"].includes(p.status)) },
    { titulo: "Prontos e em rota", lista: abertos.filter((p) => ["pronto", "em_rota"].includes(p.status)) },
  ];
  const finalizados = pedidos.filter((p) => ["entregue", "cancelado"].includes(p.status)).reverse().slice(0, 9);

  return (
    <div className="space-y-8">
      <Titulo sub="Pedidos pagos chegam aqui e no WhatsApp da filial" acao={<AutoAtualizar />}>
        Pedidos
      </Titulo>
      <div className="grid gap-6 xl:grid-cols-3">
        {colunas.map((c) => (
          <section key={c.titulo}>
            <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-white/80">
              {c.titulo} <span className="rounded-full bg-white/10 px-2 text-xs">{c.lista.length}</span>
            </h2>
            <div className="space-y-3">
              {c.lista.length === 0 && <p className="vidro-leve rounded-2xl p-4 text-sm text-suave">Nada aqui.</p>}
              {c.lista.map((p) => (
                <CartaoPedido key={p.id} p={p} />
              ))}
            </div>
          </section>
        ))}
      </div>
      {finalizados.length > 0 && (
        <section>
          <h2 className="mb-3 text-sm font-semibold text-white/80">Finalizados nas últimas 24h</h2>
          <div className="grid gap-3 opacity-80 md:grid-cols-2 xl:grid-cols-3">
            {finalizados.map((p) => (
              <CartaoPedido key={p.id} p={p} acoes={false} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
