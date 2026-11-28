"use server";
import { revalidatePath } from "next/cache";
import { exigirMatriz } from "@/lib/auth";
import { tenantAtual } from "@/lib/dados";
import * as demo from "@/lib/demo/store";
import { supabaseServidor } from "@/lib/supabase/server";

type Resultado = { ok: true; mensagem: string; id?: string } | { ok: false; erro: string };

const TIPOS: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
function tipoImagem(b: Buffer) {
  if (b[0] === 0xff && b[1] === 0xd8) return "image/jpeg";
  if (b.subarray(0, 4).toString("hex") === "89504e47") return "image/png";
  if (b.subarray(0, 4).toString() === "RIFF" && b.subarray(8, 12).toString() === "WEBP") return "image/webp";
  return null;
}

const slugify = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/['’]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

function revalidar() {
  revalidatePath("/", "layout");
}

/** Matriz cria ou edita um produto do catálogo da rede (com foto opcional, já sem fundo de preferência) */
export async function salvarProduto(form: FormData): Promise<Resultado> {
  try {
    await exigirMatriz();
    const t = (k: string) => String(form.get(k) ?? "").trim();
    const num = (k: string) => (t(k) ? Number(t(k).replace(",", ".")) : null);
    const id = t("id") || null;
    const dados: demo.DadosProduto = {
      nome: t("nome"),
      categoria_id: t("categoria_id"),
      marca: t("marca") || null,
      sku: t("sku").toUpperCase() || null,
      ean: t("ean").replace(/\D/g, "") || null,
      volume_ml: num("volume_ml"),
      teor_alcoolico: num("teor_alcoolico"),
      embalagem: t("embalagem") || null,
      vende_gelada: form.get("vende_gelada") === "on",
      destaque: form.get("destaque") === "on",
      preco: num("preco") ?? NaN,
    };
    if (dados.nome.length < 3) return { ok: false, erro: "Informe o nome do produto." };
    if (!dados.categoria_id) return { ok: false, erro: "Escolha a categoria." };
    if (!(dados.preco > 0)) return { ok: false, erro: "Informe o preço de venda." };
    if (dados.ean && ![8, 12, 13, 14].includes(dados.ean.length)) return { ok: false, erro: "Código de barras com 8, 12, 13 ou 14 dígitos." };

    let foto: { tipo: string; dados: Buffer } | null = null;
    const arq = form.get("foto");
    if (arq instanceof File && arq.size > 0) {
      if (arq.size > 3 * 1024 * 1024) return { ok: false, erro: "Foto acima de 3 MB." };
      const b = Buffer.from(await arq.arrayBuffer());
      const tipo = tipoImagem(b);
      if (!tipo) return { ok: false, erro: "A foto precisa ser JPG, PNG ou WEBP." };
      foto = { tipo, dados: b };
    }

    const sb = await supabaseServidor();
    if (!sb) {
      const p = demo.salvarProduto(id, dados, foto);
      revalidar();
      return { ok: true, mensagem: id ? "Produto atualizado." : "Produto cadastrado. O estoque começa zerado em todas as lojas.", id: p.id };
    }

    const tenant = (await tenantAtual())!;
    const linha: Record<string, unknown> = { ...dados };
    if (foto) {
      const caminho = `${tenant.id}/${slugify(dados.nome)}-${Date.now()}.${TIPOS[foto.tipo]}`;
      const up = await sb.storage.from("produtos").upload(caminho, foto.dados, { contentType: foto.tipo, upsert: false });
      if (up.error) return { ok: false, erro: "Falha ao enviar a foto: " + up.error.message };
      linha.imagem_url = sb.storage.from("produtos").getPublicUrl(caminho).data.publicUrl;
      linha.imagem_credito = null;
      linha.imagem_credito_url = null;
    }
    const r = id
      ? await sb.from("produtos").update(linha).eq("id", id).select("id").single()
      : await sb.from("produtos").insert({ ...linha, tenant_id: tenant.id, slug: slugify(dados.nome) }).select("id").single();
    if (r.error) return { ok: false, erro: r.error.code === "23505" ? "Já existe um produto com esse nome, SKU ou código de barras." : r.error.message };
    revalidar();
    return { ok: true, mensagem: id ? "Produto atualizado." : "Produto cadastrado. O estoque começa zerado em todas as lojas.", id: r.data.id };
  } catch (e) {
    return { ok: false, erro: e instanceof Error ? e.message : String(e) };
  }
}

/** Tira de linha (some de todas as lojas) ou volta a vender */
export async function alternarProdutoAtivo(id: string, ativo: boolean): Promise<Resultado> {
  try {
    await exigirMatriz();
    const sb = await supabaseServidor();
    if (!sb) demo.alternarProduto(id, ativo);
    else {
      const { error } = await sb.from("produtos").update({ ativo }).eq("id", id);
      if (error) return { ok: false, erro: error.message };
    }
    revalidar();
    return { ok: true, mensagem: ativo ? "Produto de volta às lojas." : "Produto fora de linha." };
  } catch (e) {
    return { ok: false, erro: e instanceof Error ? e.message : String(e) };
  }
}
