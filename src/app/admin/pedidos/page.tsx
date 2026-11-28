import { reais } from "@/lib/formatar";
import { supabaseServidor } from "@/lib/supabase/server";
import { ROTULO_CANAL, ROTULO_STATUS, type Canal, type StatusPedido } from "@/lib/tipos";
import { AcoesPedido, AtualizarAoVivo } from "./acoes";

export const metadata = { title: "Pedidos" };

interface Linha {
  id: string;
  numero: number;
  canal: Canal;
  status: StatusPedido;
  tipo_entrega: "retirada" | "entrega";
  cliente_nome: string | null;
  cliente_telefone: string | null;
  endereco_entrega: Record<string, string> | null;
  forma_pagamento: string;
  troco_para: number | null;
  total: number;
  created_at: string;
  itens_pedido: { nome: string; quantidade: number; gelada: boolean }[];
}

export default async function PedidosPage() {
  const sb = await supabaseServidor();
  let pedidos: Linha[] = [];
  if (sb) {
    const { data } = await sb
      .from("pedidos")
      .select("id, numero, canal, status, tipo_entrega, cliente_nome, cliente_telefone, endereco_entrega, forma_pagamento, troco_para, total, created_at, itens_pedido(nome, quantidade, gelada)")
      .not("status", "in", "(entregue,cancelado)")
      .order("created_at", { ascending: true })
      .limit(100);
    pedidos = (data as Linha[]) ?? [];
  }

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Pedidos em andamento</h1>
        {sb && <AtualizarAoVivo />}
      </div>
      {!sb && <p className="text-sm text-suave">No modo demonstração os pedidos não são gravados. Conecte o Supabase para ver a fila real.</p>}
      {sb && pedidos.length === 0 && <p className="text-sm text-suave">Nenhum pedido em andamento. 🎉</p>}
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {pedidos.map((p) => (
          <article key={p.id} className="rounded-2xl border border-borda bg-superficie p-4 text-sm">
            <header className="flex items-center justify-between">
              <span className="text-lg font-black">#{p.numero}</span>
              <span className="rounded-full bg-borda px-2 py-0.5 text-xs">{ROTULO_CANAL[p.canal]}</span>
            </header>
            <div className="mt-1 text-xs text-suave">
              {new Date(p.created_at).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" })} ·{" "}
              {ROTULO_STATUS[p.status]}
            </div>
            <ul className="my-3 space-y-0.5">
              {p.itens_pedido.map((i, k) => (
                <li key={k}>
                  {i.quantidade}× {i.nome} {i.gelada && <span className="text-gelado">❄</span>}
                </li>
              ))}
            </ul>
            <div className="space-y-0.5 text-xs text-suave">
              {p.cliente_nome && (
                <div>
                  {p.cliente_nome} · {p.cliente_telefone}
                </div>
              )}
              {p.tipo_entrega === "entrega" && p.endereco_entrega ? (
                <div>
                  🛵 {p.endereco_entrega.logradouro}, {p.endereco_entrega.numero} — {p.endereco_entrega.bairro}
                  {p.endereco_entrega.complemento && ` (${p.endereco_entrega.complemento})`}
                </div>
              ) : (
                <div>🏪 Retirada no balcão</div>
              )}
              <div>
                {p.forma_pagamento.toUpperCase()}
                {p.troco_para ? ` · troco p/ ${reais(Number(p.troco_para))}` : ""}
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between">
              <span className="text-base font-bold text-marca">{reais(Number(p.total))}</span>
              <AcoesPedido id={p.id} status={p.status} tipoEntrega={p.tipo_entrega} />
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
