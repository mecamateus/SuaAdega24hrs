"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ImagePlus } from "lucide-react";
import { alternarProdutoAtivo, salvarProduto } from "@/app/actions/catalogo";
import type { Categoria, Produto } from "@/lib/tipos";

const Campo = ({ t, children, className = "" }: { t: string; children: React.ReactNode; className?: string }) => (
  <label className={`block space-y-1 text-xs text-suave ${className}`}>
    <span>{t}</span>
    {children}
  </label>
);

/** Cadastro/edição de produto do catálogo da rede */
export function FormProduto({ produto, categorias }: { produto?: Produto & { ativo?: boolean }; categorias: Categoria[] }) {
  const router = useRouter();
  const [pendente, iniciar] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; texto: string } | null>(null);
  const [previa, setPrevia] = useState<string | null>(produto?.imagem_url ?? null);
  const novo = !produto;
  const dec = (v: number | null | undefined) => (v == null ? "" : String(v).replace(".", ","));

  return (
    <form
      action={(f) =>
        iniciar(async () => {
          const r = await salvarProduto(f);
          setMsg(r.ok ? { ok: true, texto: r.mensagem } : { ok: false, texto: r.erro });
          if (r.ok && novo) router.replace(`/matriz/produtos?editar=${r.id}`);
        })
      }
      className="grid gap-5 lg:grid-cols-[200px_1fr]"
    >
      {produto && <input type="hidden" name="id" value={produto.id} />}
      <label className="group relative mx-auto grid aspect-square w-full max-w-[200px] cursor-pointer place-items-center overflow-hidden rounded-2xl border border-dashed border-white/15 bg-white/[0.03] hover:bg-white/[0.06]">
        {previa ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={previa} alt="" className="h-full w-full object-contain p-3" />
        ) : (
          <span className="flex flex-col items-center gap-2 text-xs text-suave">
            <ImagePlus className="h-7 w-7" /> Foto do produto
          </span>
        )}
        <span className="absolute inset-x-0 bottom-0 bg-black/60 py-1 text-center text-[11px] text-white/80 opacity-0 transition group-hover:opacity-100">
          {previa ? "trocar foto" : "JPG, PNG ou WEBP · fundo transparente fica melhor"}
        </span>
        <input
          type="file"
          name="foto"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) setPrevia(URL.createObjectURL(f));
          }}
        />
      </label>

      <div className="grid gap-3 sm:grid-cols-6">
        <Campo t="Nome completo (como aparece na loja)" className="sm:col-span-4">
          <input name="nome" required defaultValue={produto?.nome} placeholder="Cerveja Heineken Long Neck 330ml" className="campo text-sm" />
        </Campo>
        <Campo t="Categoria" className="sm:col-span-2">
          <select name="categoria_id" required defaultValue={produto?.categoria_id ?? categorias[0]?.id} className="campo text-sm">
            {categorias.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nome}
              </option>
            ))}
          </select>
        </Campo>
        <Campo t="Preço de venda (R$)" className="sm:col-span-2">
          <input name="preco" required inputMode="decimal" defaultValue={dec(produto?.preco)} className="campo text-sm" />
        </Campo>
        <Campo t="Marca" className="sm:col-span-2">
          <input name="marca" defaultValue={produto?.marca ?? ""} className="campo text-sm" />
        </Campo>
        <Campo t="Embalagem" className="sm:col-span-2">
          <input name="embalagem" list="embalagens" defaultValue={produto?.embalagem ?? ""} placeholder="lata, long neck…" className="campo text-sm" />
          <datalist id="embalagens">
            {["lata", "long neck", "garrafa", "pack", "pet", "caixa", "pacote", "saco", "unidade"].map((e) => (
              <option key={e} value={e} />
            ))}
          </datalist>
        </Campo>
        <Campo t="SKU (código interno)" className="sm:col-span-2">
          <input name="sku" defaultValue={produto?.sku ?? ""} placeholder="CER-031" className="campo font-mono text-sm uppercase" />
        </Campo>
        <Campo t="Código de barras (EAN)" className="sm:col-span-2">
          <input name="ean" inputMode="numeric" defaultValue={produto?.ean ?? ""} className="campo font-mono text-sm" />
        </Campo>
        <div className="grid grid-cols-2 gap-3 sm:col-span-2">
          <Campo t="Volume (ml)">
            <input name="volume_ml" inputMode="numeric" defaultValue={produto?.volume_ml ?? ""} className="campo text-sm" />
          </Campo>
          <Campo t="Teor alcoólico (%)">
            <input name="teor_alcoolico" inputMode="decimal" defaultValue={dec(produto?.teor_alcoolico)} className="campo text-sm" />
          </Campo>
        </div>
        <div className="flex flex-wrap items-center gap-5 text-sm sm:col-span-6">
          <label className="flex items-center gap-2">
            <input type="checkbox" name="vende_gelada" defaultChecked={produto?.vende_gelada} /> Vende gelada
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" name="destaque" defaultChecked={produto?.destaque} /> Destaque na página inicial
          </label>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-3 sm:col-span-6">
          {msg && <p className={`mr-auto text-sm ${msg.ok ? "text-emerald-400" : "text-red-400"}`}>{msg.texto}</p>}
          {produto && (
            <button
              type="button"
              disabled={pendente}
              onClick={() =>
                iniciar(async () => {
                  const r = await alternarProdutoAtivo(produto.id, !produto.ativo);
                  setMsg(r.ok ? { ok: true, texto: r.mensagem } : { ok: false, texto: r.erro });
                })
              }
              className="rounded-full border border-white/10 px-4 py-2.5 text-sm text-white/75 hover:text-white"
            >
              {produto.ativo === false ? "Voltar a vender" : "Tirar de linha"}
            </button>
          )}
          <button disabled={pendente} className="rounded-full bg-marca px-6 py-2.5 text-sm font-semibold text-black disabled:opacity-50">
            {pendente ? "Salvando…" : novo ? "Cadastrar produto" : "Salvar alterações"}
          </button>
        </div>
      </div>
    </form>
  );
}
