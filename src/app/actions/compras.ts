"use server";
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { exigirEquipe, podeNaLoja } from "@/lib/auth";
import { listarLojas, tenantAtual } from "@/lib/dados";
import * as demo from "@/lib/demo/store";
import { supabaseServidor } from "@/lib/supabase/server";
import type { ProdutoNovo, TipoNota } from "@/lib/tipos";

type Resultado = { ok: true; mensagem: string } | { ok: false; erro: string };

export interface ItemCompraForm {
  produto_id?: string;
  novo?: ProdutoNovo;
  quantidade: number;
  custo_unitario: number;
}

const MAX_BYTES = 4 * 1024 * 1024;
const EXTENSAO: Record<TipoNota, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "application/pdf": "pdf" };

/** Confere o tipo pelo conteúdo do arquivo (não confia na extensão nem no navegador) */
function tipoReal(b: Buffer): TipoNota | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (b.subarray(0, 4).toString() === "RIFF" && b.subarray(8, 12).toString() === "WEBP") return "image/webp";
  if (b.subarray(0, 5).toString() === "%PDF-") return "application/pdf";
  return null;
}

/** Compra local da filial: nota fiscal obrigatória (foto, PDF ou foto do cupom). Produto novo nasce exclusivo da filial. */
export async function registrarCompra(form: FormData): Promise<Resultado> {
  try {
    const s = await exigirEquipe(["admin_filial", "gerente", "estoquista"]);
    const lojaId = String(form.get("loja_id"));
    const loja = (await listarLojas()).find((l) => l.id === lojaId);
    if (!loja || !podeNaLoja(s, loja.id)) return { ok: false, erro: "Sem permissão nesta filial" };
    if (loja.tipo !== "filial") return { ok: false, erro: "Compras locais são das filiais" };

    const arquivo = form.get("nota");
    if (!(arquivo instanceof File) || arquivo.size === 0) return { ok: false, erro: "Anexe a nota fiscal (foto, PDF ou foto do cupom)." };
    if (arquivo.size > MAX_BYTES) return { ok: false, erro: "Arquivo da nota acima de 4 MB." };
    const dados = Buffer.from(await arquivo.arrayBuffer());
    const tipo = tipoReal(dados);
    if (!tipo) return { ok: false, erro: "A nota precisa ser uma foto (JPG, PNG, WEBP) ou um PDF." };

    const t = (k: string) => String(form.get(k) ?? "").trim();
    const fornecedor = t("fornecedor");
    if (fornecedor.length < 2) return { ok: false, erro: "Informe o fornecedor." };
    let itens: ItemCompraForm[];
    try {
      itens = JSON.parse(t("itens"));
    } catch {
      return { ok: false, erro: "Itens inválidos." };
    }
    if (!Array.isArray(itens) || itens.length === 0) return { ok: false, erro: "Adicione ao menos um produto." };
    for (const i of itens) {
      if (!Number.isInteger(i.quantidade) || i.quantidade <= 0 || i.quantidade > 100000) return { ok: false, erro: "Quantidade inválida." };
      if (!(i.custo_unitario >= 0)) return { ok: false, erro: "Informe o custo unitário de cada item." };
      if (i.novo && (i.novo.nome?.trim().length < 3 || !(i.novo.preco > 0) || !i.novo.categoria_id))
        return { ok: false, erro: "Produto novo precisa de nome, categoria e preço de venda." };
      if (!i.novo && !i.produto_id) return { ok: false, erro: "Item sem produto." };
    }
    const compra = {
      fornecedor: fornecedor.slice(0, 120),
      fornecedor_cnpj: t("fornecedor_cnpj") || null,
      numero_nota: t("numero_nota") || null,
      data_compra: /^\d{4}-\d{2}-\d{2}$/.test(t("data_compra")) ? t("data_compra") : new Date().toISOString().slice(0, 10),
      observacao: t("observacao").slice(0, 500) || null,
      nota_tipo: tipo,
    };
    const novos = itens.filter((i) => i.novo).length;

    const sb = await supabaseServidor();
    if (!sb) {
      const c = demo.como(s.autor, () => demo.registrarCompra(lojaId, compra, itens, dados));
      revalidatePath("/admin", "layout");
      revalidatePath("/matriz", "layout");
      return { ok: true, mensagem: `Compra #${c.numero} registrada: ${itens.length} itens no estoque${novos ? `, ${novos} produto(s) novo(s) cadastrado(s)` : ""}.` };
    }

    const tenant = (await tenantAtual())!;
    const caminho = `${tenant.id}/${lojaId}/${randomUUID()}.${EXTENSAO[tipo]}`;
    const up = await sb.storage.from("notas-fiscais").upload(caminho, dados, { contentType: tipo, upsert: false });
    if (up.error) return { ok: false, erro: "Falha ao enviar a nota: " + up.error.message };
    const { error } = await sb.rpc("registrar_compra", { p_loja: lojaId, p_compra: { ...compra, nota_path: caminho }, p_itens: itens });
    if (error) {
      await sb.storage.from("notas-fiscais").remove([caminho]);
      return { ok: false, erro: error.message };
    }
    revalidatePath("/admin", "layout");
    revalidatePath("/matriz", "layout");
    return { ok: true, mensagem: `Compra registrada: ${itens.length} itens no estoque${novos ? `, ${novos} produto(s) novo(s)` : ""}.` };
  } catch (e) {
    return { ok: false, erro: e instanceof Error ? e.message : String(e) };
  }
}
