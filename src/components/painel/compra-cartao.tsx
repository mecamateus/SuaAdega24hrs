import { FileText, ImageIcon } from "lucide-react";
import { reais } from "@/lib/formatar";
import type { Compra } from "@/lib/tipos";
import { IncluirNaRede } from "./incluir-rede";
import { dataHora } from "./ui";

/** `exclusivos`: ids dos produtos ainda só da filial — quando informado (visão da matriz), mostra o botão de incluir na rede */
export function CartaoCompra({ c, loja, exclusivos }: { c: Compra; loja?: string; exclusivos?: Set<string> }) {
  const novos = c.itens.filter((i) => i.produto_novo).length;
  return (
    <article className="vidro rounded-2xl p-4 text-sm">
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="truncate font-medium">
            Compra #{c.numero} · {c.fornecedor}
          </div>
          <div className="text-xs text-suave">
            {loja && `${loja} · `}
            {dataHora(c.created_at)}
            {c.numero_nota && ` · nota ${c.numero_nota}`}
          </div>
        </div>
        <span className="shrink-0 font-display font-semibold text-marca">{reais(c.valor_total)}</span>
      </header>
      <ul className="my-3 space-y-0.5">
        {c.itens.map((i) => (
          <li key={i.produto_id} className="flex justify-between gap-3">
            <span className="truncate">
              {i.quantidade}× {i.nome} {i.produto_novo && <span className="ml-1 rounded-full bg-marca/15 px-1.5 text-[10px] font-medium text-marca">produto novo</span>}
              {i.produto_novo && exclusivos && !exclusivos.has(i.produto_id) && <span className="ml-1 rounded-full bg-emerald-400/15 px-1.5 text-[10px] text-emerald-300">já em todas as filiais</span>}
            </span>
            <span className="shrink-0 text-xs text-suave">{reais(i.custo_unitario)}/un.</span>
          </li>
        ))}
      </ul>
      {exclusivos && c.itens.some((i) => exclusivos.has(i.produto_id)) && (
        <div className="mb-3 flex flex-wrap gap-2">
          {c.itens
            .filter((i) => exclusivos.has(i.produto_id))
            .map((i) => (
              <IncluirNaRede key={i.produto_id} produtoId={i.produto_id} nome={i.nome} />
            ))}
        </div>
      )}
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs text-suave">{novos ? `${novos} produto(s) cadastrado(s) nesta compra` : `${c.itens.length} item(ns)`}</span>
        <a href={`/api/notas/${c.id}`} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 rounded-full border border-white/10 px-3 py-1.5 text-xs hover:bg-white/[0.06]">
          {c.nota_tipo === "application/pdf" ? <FileText className="h-3.5 w-3.5" /> : <ImageIcon className="h-3.5 w-3.5" />} Ver nota
        </a>
      </div>
    </article>
  );
}
