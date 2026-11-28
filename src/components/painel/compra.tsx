"use client";
import { useRef, useState, useTransition } from "react";
import { Camera, FileText, PackagePlus, Paperclip, Trash2, X } from "lucide-react";
import { registrarCompra, type ItemCompraForm } from "@/app/actions/compras";
import { reais } from "@/lib/formatar";
import type { Categoria } from "@/lib/tipos";
import { Busca, type ProdutoSimples } from "./estoque";

type Linha = ItemCompraForm & { chave: string; nome: string };

/** Reduz fotos para no máx. 1800px (JPEG) antes de enviar: nota legível e upload leve no 4G */
async function prepararArquivo(f: File): Promise<File> {
  if (!f.type.startsWith("image/") || f.size < 600_000) return f;
  const img = await createImageBitmap(f).catch(() => null);
  if (!img) return f;
  const escala = Math.min(1, 1800 / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.round(img.width * escala);
  c.height = Math.round(img.height * escala);
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", 0.82));
  return blob ? new File([blob], f.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" }) : f;
}

const num = (v: string) => Number(v.replace(",", ".")) || 0;

export function FormCompra({ lojaId, produtos, categorias }: { lojaId: string; produtos: ProdutoSimples[]; categorias: Categoria[] }) {
  const [nota, setNota] = useState<File | null>(null);
  const [previa, setPrevia] = useState<string | null>(null);
  const [linhas, setLinhas] = useState<Linha[]>([]);
  const [pendente, iniciar] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; texto: string } | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  async function escolherNota(f: File | undefined) {
    if (!f) return;
    if (!/^(image\/(jpeg|png|webp|heic|heif)|application\/pdf)$/.test(f.type) && !f.type.startsWith("image/")) {
      setMsg({ ok: false, texto: "Use foto (JPG, PNG) ou PDF." });
      return;
    }
    const pronto = await prepararArquivo(f);
    if (pronto.size > 4 * 1024 * 1024) return setMsg({ ok: false, texto: "Arquivo acima de 4 MB. Tire a foto de novo ou envie um PDF menor." });
    setMsg(null);
    setNota(pronto);
    setPrevia(pronto.type.startsWith("image/") ? URL.createObjectURL(pronto) : null);
  }

  const mudar = (chave: string, d: Partial<Linha>) => setLinhas((l) => l.map((x) => (x.chave === chave ? { ...x, ...d } : x)));
  const mudarNovo = (chave: string, d: Partial<NonNullable<Linha["novo"]>>) => setLinhas((l) => l.map((x) => (x.chave === chave && x.novo ? { ...x, novo: { ...x.novo, ...d } } : x)));
  const total = linhas.reduce((s, l) => s + l.quantidade * l.custo_unitario, 0);
  const novos = linhas.filter((l) => l.novo).length;

  return (
    <form
      ref={formRef}
      className="space-y-5"
      action={(f) =>
        iniciar(async () => {
          if (!nota) return setMsg({ ok: false, texto: "A nota fiscal é obrigatória." });
          f.set("nota", nota);
          f.set("loja_id", lojaId);
          f.set("itens", JSON.stringify(linhas.map(({ produto_id, novo, quantidade, custo_unitario }) => ({ produto_id, novo, quantidade, custo_unitario }))));
          const r = await registrarCompra(f);
          setMsg(r.ok ? { ok: true, texto: r.mensagem } : { ok: false, texto: r.erro });
          if (r.ok) {
            setLinhas([]);
            setNota(null);
            setPrevia(null);
            formRef.current?.reset();
          }
        })
      }
    >
      {/* 1. Nota fiscal (obrigatória) */}
      <div>
        <div className="mb-2 flex items-center gap-2 text-sm font-medium">
          <span className="grid h-6 w-6 place-items-center rounded-full bg-marca text-xs font-bold text-black">1</span> Nota fiscal da compra
          <span className="rounded-full bg-red-500/15 px-2 py-0.5 text-[11px] text-red-300">obrigatória</span>
        </div>
        {nota ? (
          <div className="vidro-leve flex items-center gap-3 rounded-2xl p-3">
            {previa ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={previa} alt="Prévia da nota" className="h-20 w-16 rounded-lg bg-white object-cover" />
            ) : (
              <div className="grid h-20 w-16 place-items-center rounded-lg bg-white/10">
                <FileText className="h-7 w-7 text-white/70" />
              </div>
            )}
            <div className="min-w-0 flex-1 text-sm">
              <div className="truncate">{nota.name}</div>
              <div className="text-xs text-suave">
                {nota.type === "application/pdf" ? "PDF" : "Foto"} · {(nota.size / 1024).toFixed(0)} KB
              </div>
            </div>
            <button type="button" onClick={() => (setNota(null), setPrevia(null))} className="text-suave hover:text-white" aria-label="Remover nota">
              <X className="h-5 w-5" />
            </button>
          </div>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-marca/40 bg-marca/5 p-5 text-sm text-marca transition hover:bg-marca/10">
              <Camera className="h-5 w-5" /> Fotografar nota ou cupom
              <input type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => escolherNota(e.target.files?.[0])} />
            </label>
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-white/15 p-5 text-sm text-white/75 transition hover:bg-white/[0.04]">
              <Paperclip className="h-5 w-5" /> Enviar PDF ou imagem
              <input type="file" accept="image/*,application/pdf" className="hidden" onChange={(e) => escolherNota(e.target.files?.[0])} />
            </label>
          </div>
        )}
      </div>

      {/* 2. Fornecedor */}
      <div>
        <div className="mb-2 flex items-center gap-2 text-sm font-medium">
          <span className="grid h-6 w-6 place-items-center rounded-full bg-marca text-xs font-bold text-black">2</span> Fornecedor
        </div>
        <div className="grid gap-3 sm:grid-cols-[2fr_1fr]">
          <input name="fornecedor" required placeholder="Ex.: Atacadão Pampulha" className="campo text-sm" />
          <input name="fornecedor_cnpj" placeholder="CNPJ (opcional)" className="campo text-sm" />
          <input name="numero_nota" placeholder="Nº da nota / cupom" className="campo text-sm" />
          <input name="data_compra" type="date" defaultValue={new Date().toLocaleDateString("en-CA")} className="campo text-sm" />
        </div>
      </div>

      {/* 3. Itens */}
      <div>
        <div className="mb-2 flex items-center gap-2 text-sm font-medium">
          <span className="grid h-6 w-6 place-items-center rounded-full bg-marca text-xs font-bold text-black">3</span> Produtos comprados
        </div>
        <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
          <Busca
            produtos={produtos}
            placeholder="Produto que já existe no catálogo…"
            onEscolher={(p) =>
              setLinhas((l) => (l.some((x) => x.produto_id === p.id) ? l : [...l, { chave: p.id, produto_id: p.id, nome: p.nome, quantidade: 12, custo_unitario: 0 }]))
            }
          />
          <button
            type="button"
            onClick={() =>
              setLinhas((l) => [
                ...l,
                { chave: "novo-" + Date.now(), nome: "", novo: { nome: "", categoria_id: categorias[0]?.id ?? "", preco: 0, vende_gelada: false }, quantidade: 6, custo_unitario: 0 },
              ])
            }
            className="flex items-center justify-center gap-2 rounded-2xl border border-white/10 px-4 py-2.5 text-sm hover:bg-white/[0.06]"
          >
            <PackagePlus className="h-4 w-4" /> Produto novo
          </button>
        </div>

        <div className="mt-3 space-y-2">
          {linhas.map((l) => (
            <div key={l.chave} className={`rounded-2xl p-3 ${l.novo ? "border border-marca/30 bg-marca/[0.04]" : "vidro-leve"}`}>
              {l.novo ? (
                <div className="mb-2 grid gap-2 sm:grid-cols-6">
                  <div className="text-[11px] font-medium uppercase tracking-wider text-marca sm:col-span-6">Produto novo · fica no catálogo desta filial</div>
                  <input value={l.novo.nome} onChange={(e) => mudarNovo(l.chave, { nome: e.target.value })} placeholder="Nome completo (ex.: Cerveja X IPA 500ml)" className="campo text-sm sm:col-span-4" />
                  <select value={l.novo.categoria_id} onChange={(e) => mudarNovo(l.chave, { categoria_id: e.target.value })} className="campo text-sm sm:col-span-2">
                    {categorias.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nome}
                      </option>
                    ))}
                  </select>
                  <input value={l.novo.marca ?? ""} onChange={(e) => mudarNovo(l.chave, { marca: e.target.value })} placeholder="Marca" className="campo text-sm sm:col-span-2" />
                  <input onChange={(e) => mudarNovo(l.chave, { volume_ml: num(e.target.value) || null })} placeholder="Volume (ml)" inputMode="numeric" className="campo text-sm sm:col-span-1" />
                  <input onChange={(e) => mudarNovo(l.chave, { ean: e.target.value.replace(/\D/g, "") })} placeholder="Código de barras" inputMode="numeric" className="campo text-sm sm:col-span-2" />
                  <label className="flex items-center gap-2 text-xs text-suave sm:col-span-1">
                    <input type="checkbox" checked={!!l.novo.vende_gelada} onChange={(e) => mudarNovo(l.chave, { vende_gelada: e.target.checked })} /> gelada
                  </label>
                </div>
              ) : (
                <div className="mb-2 truncate text-sm">{l.nome}</div>
              )}
              <div className="flex flex-wrap items-end gap-2">
                <label className="text-xs text-suave">
                  Qtd.
                  <input value={l.quantidade} onChange={(e) => mudar(l.chave, { quantidade: Number(e.target.value.replace(/\D/g, "")) || 0 })} inputMode="numeric" className="campo mt-1 w-20 text-sm" />
                </label>
                <label className="text-xs text-suave">
                  Custo unit. (R$)
                  <input onChange={(e) => mudar(l.chave, { custo_unitario: num(e.target.value) })} inputMode="decimal" placeholder="0,00" className="campo mt-1 w-28 text-sm" />
                </label>
                {l.novo && (
                  <label className="text-xs text-suave">
                    Preço de venda (R$)
                    <input onChange={(e) => mudarNovo(l.chave, { preco: num(e.target.value) })} inputMode="decimal" placeholder="0,00" className="campo mt-1 w-32 text-sm" />
                  </label>
                )}
                <span className="ml-auto pb-3 text-sm text-suave">{reais(l.quantidade * l.custo_unitario)}</span>
                <button type="button" onClick={() => setLinhas((x) => x.filter((y) => y.chave !== l.chave))} className="pb-3 text-suave hover:text-red-400" aria-label="Remover">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <input name="observacao" placeholder="Observação (opcional)" className="campo text-sm" />

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
        <div className="text-sm">
          Total da compra <span className="font-display text-xl font-semibold text-marca">{reais(total)}</span>
          {novos > 0 && <span className="ml-2 text-xs text-suave">· {novos} produto(s) novo(s)</span>}
        </div>
        <button disabled={pendente || !nota || linhas.length === 0} className="rounded-full bg-marca px-6 py-2.5 text-sm font-semibold text-black disabled:opacity-40">
          {pendente ? "Registrando…" : "Registrar compra e dar entrada"}
        </button>
      </div>
      {!nota && linhas.length > 0 && <p className="text-xs text-orange-300">Anexe a nota fiscal para registrar.</p>}
      {msg && <p className={`text-sm ${msg.ok ? "text-emerald-400" : "text-red-400"}`}>{msg.texto}</p>}
    </form>
  );
}
