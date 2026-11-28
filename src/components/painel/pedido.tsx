import { Bike, MessageCircle, Store } from "lucide-react";
import { reais } from "@/lib/formatar";
import { ROTULO_CANAL, ROTULO_PAGAMENTO, ROTULO_STATUS, ROTULO_STATUS_PAGAMENTO, type Pedido } from "@/lib/tipos";
import { AcoesPedido } from "./acoes-pedido";
import { Selo, hora } from "./ui";

export function CartaoPedido({ p, loja, acoes = true }: { p: Pedido; loja?: string; acoes?: boolean }) {
  const fone = (p.cliente_telefone ?? "").replace(/\D/g, "");
  return (
    <article className="vidro flex flex-col rounded-2xl p-4 text-sm">
      <header className="flex items-start justify-between gap-2">
        <div>
          <div className="font-display text-lg font-semibold">#{p.numero}</div>
          <div className="text-xs text-suave">
            {hora(p.created_at)} · {ROTULO_CANAL[p.canal]}
            {loja && ` · ${loja}`}
          </div>
        </div>
        <div className="flex flex-col items-end gap-1">
          <Selo tipo={p.status}>{ROTULO_STATUS[p.status]}</Selo>
          {p.status_pagamento !== "nao_se_aplica" && <Selo tipo={p.status_pagamento}>{ROTULO_STATUS_PAGAMENTO[p.status_pagamento]}</Selo>}
        </div>
      </header>
      <ul className="my-3 space-y-0.5">
        {p.itens.map((i, k) => (
          <li key={k} className="flex justify-between gap-2">
            <span>
              {i.quantidade}× {i.nome} {i.gelada && <span className="text-gelado">❄</span>}
            </span>
          </li>
        ))}
      </ul>
      <div className="space-y-1 text-xs text-suave">
        {p.cliente_nome && (
          <div className="flex items-center gap-1.5">
            {p.cliente_nome}
            {fone && (
              <a href={`https://wa.me/${fone.length <= 11 ? "55" + fone : fone}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-emerald-400 hover:underline">
                <MessageCircle className="h-3 w-3" /> {p.cliente_telefone}
              </a>
            )}
          </div>
        )}
        {p.tipo_entrega === "entrega" && p.endereco_entrega ? (
          <div className="flex items-start gap-1.5">
            <Bike className="mt-0.5 h-3 w-3 shrink-0" /> {p.endereco_entrega.logradouro}, {p.endereco_entrega.numero} — {p.endereco_entrega.bairro}
            {p.endereco_entrega.complemento && ` (${p.endereco_entrega.complemento})`}
          </div>
        ) : (
          <div className="flex items-center gap-1.5">
            <Store className="h-3 w-3" /> Retirada na loja
          </div>
        )}
        <div>
          {ROTULO_PAGAMENTO[p.forma_pagamento]}
          {p.troco_para ? ` · troco p/ ${reais(p.troco_para)}` : ""}
        </div>
        {p.observacao && <div className="italic">“{p.observacao}”</div>}
      </div>
      <div className="mt-auto flex items-center justify-between gap-2 pt-3">
        <span className="font-display text-base font-semibold text-marca">{reais(p.total)}</span>
        {acoes && <AcoesPedido id={p.id} status={p.status} tipoEntrega={p.tipo_entrega} aguardandoPagamento={p.status_pagamento === "aguardando"} />}
      </div>
    </article>
  );
}
