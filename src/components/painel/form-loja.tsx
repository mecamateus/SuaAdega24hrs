"use client";
import { useState, useTransition } from "react";
import { atualizarFilial, cadastrarFilial } from "@/app/actions/gestao";
import type { Loja } from "@/lib/tipos";

const Rotulo = ({ t, children }: { t: string; children: React.ReactNode }) => (
  <label className="block space-y-1">
    <span className="text-xs text-suave">{t}</span>
    {children}
  </label>
);

/** Cadastro (matriz) ou edição (filial) dos dados de uma filial */
export function FormLoja({ loja }: { loja?: Loja }) {
  const [pendente, iniciar] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; texto: string } | null>(null);
  const [slug, setSlug] = useState(loja?.slug ?? "");
  const novo = !loja;
  const e = loja?.endereco ?? {};

  return (
    <form
      action={(f) =>
        iniciar(async () => {
          const r = novo ? await cadastrarFilial(f) : await atualizarFilial(f);
          setMsg(r.ok ? { ok: true, texto: r.mensagem ?? "Salvo." } : { ok: false, texto: r.erro });
        })
      }
      className="grid gap-3 sm:grid-cols-6"
    >
      {loja && <input type="hidden" name="loja_id" value={loja.id} />}
      <div className="sm:col-span-3">
        <Rotulo t="Nome da filial">
          <input
            name="nome"
            required
            defaultValue={loja?.nome}
            placeholder="Filial Buritis"
            className="campo text-sm"
            onChange={(ev) =>
              novo &&
              setSlug(
                ev.target.value
                  .normalize("NFD")
                  .replace(/[̀-ͯ]/g, "")
                  .toLowerCase()
                  .replace(/^filial\s+/, "")
                  .replace(/[^a-z0-9]+/g, "-")
                  .replace(/^-|-$/g, "")
              )
            }
          />
        </Rotulo>
      </div>
      <div className="sm:col-span-3">
        <Rotulo t="Endereço da loja online">
          <div className="flex items-center gap-1">
            <span className="text-sm text-suave">/f/</span>
            <input name="slug" value={slug} onChange={(ev) => setSlug(ev.target.value.toLowerCase())} disabled={!novo} required className="campo text-sm disabled:opacity-60" />
          </div>
        </Rotulo>
      </div>
      <div className="sm:col-span-3">
        <Rotulo t="WhatsApp que recebe os pedidos (com 55 + DDD)">
          <input name="whatsapp" required defaultValue={loja?.whatsapp ?? ""} placeholder="5531999990000" inputMode="tel" className="campo text-sm" />
        </Rotulo>
      </div>
      <div className="sm:col-span-3">
        <Rotulo t="Chave Pix da filial">
          <input name="chave_pix" defaultValue={loja?.chave_pix ?? ""} placeholder="CNPJ, e-mail ou chave aleatória" className="campo text-sm" />
        </Rotulo>
      </div>
      <div className="sm:col-span-3">
        <Rotulo t="Taxa de entrega (R$)">
          <input name="taxa_entrega" required defaultValue={loja?.taxa_entrega ?? "7,90"} inputMode="decimal" className="campo text-sm" />
        </Rotulo>
      </div>
      <div className="sm:col-span-3">
        <Rotulo t="Pedido mínimo (R$)">
          <input name="pedido_minimo" required defaultValue={loja?.pedido_minimo ?? "30"} inputMode="decimal" className="campo text-sm" />
        </Rotulo>
      </div>
      <div className="sm:col-span-4">
        <Rotulo t="Rua / avenida">
          <input name="logradouro" defaultValue={e.logradouro} className="campo text-sm" />
        </Rotulo>
      </div>
      <div className="sm:col-span-2">
        <Rotulo t="Número">
          <input name="numero" defaultValue={e.numero} className="campo text-sm" />
        </Rotulo>
      </div>
      <div className="sm:col-span-2">
        <Rotulo t="Bairro">
          <input name="bairro" defaultValue={e.bairro} className="campo text-sm" />
        </Rotulo>
      </div>
      <div className="sm:col-span-2">
        <Rotulo t="Cidade">
          <input name="cidade" defaultValue={e.cidade ?? "Belo Horizonte"} className="campo text-sm" />
        </Rotulo>
      </div>
      <div className="grid grid-cols-[70px_1fr] gap-3 sm:col-span-2">
        <Rotulo t="UF">
          <input name="uf" defaultValue={e.uf ?? "MG"} maxLength={2} className="campo text-sm uppercase" />
        </Rotulo>
        <Rotulo t="CEP">
          <input name="cep" defaultValue={e.cep} className="campo text-sm" />
        </Rotulo>
      </div>
      <div className="flex items-center justify-end gap-3 sm:col-span-6">
        {msg && <p className={`text-sm ${msg.ok ? "text-emerald-400" : "text-red-400"}`}>{msg.texto}</p>}
        <button disabled={pendente} className="rounded-full bg-marca px-6 py-2.5 text-sm font-semibold text-black disabled:opacity-50">
          {pendente ? "Salvando…" : novo ? "Cadastrar filial" : "Salvar"}
        </button>
      </div>
    </form>
  );
}
