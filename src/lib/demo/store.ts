import "server-only";
import demo from "../../../supabase/catalogo-demo.json";
import { saldoDemo } from "./saldo";
import { promocaoAtiva, type Membro, type PapelEquipe, type Compra, type Endereco, type FormaPagamento, type Loja, type Pedido, type Produto, type ProdutoNovo, type Promocao, type PromocaoVigente, type Solicitacao, type StatusPedido, type TipoMovimentacao, type TipoNota } from "../tipos";

/**
 * Banco em memória usado quando o Supabase não está configurado (demonstração no Vercel).
 * Espelha as regras das funções SQL (supabase/migrations/…_matriz_filiais.sql).
 * Os dados reiniciam quando o servidor reinicia.
 */

export const slugify = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/['’]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export interface Movimentacao {
  id: number;
  loja_id: string;
  produto_id: string;
  tipo: TipoMovimentacao;
  quantidade: number;
  saldo_apos: number;
  observacao: string | null;
  created_at: string;
  compra_id?: string | null;
  autor?: string | null;
}

interface Banco {
  produtos: Omit<Produto, "estoque" | "estoque_minimo">[];
  base: Map<string, { estoque: number; min: number }>;
  lojas: Loja[];
  estoque: Map<string, Map<string, { q: number; min: number }>>; // loja -> produto -> saldo
  pedidos: Pedido[];
  solicitacoes: Solicitacao[];
  movs: Movimentacao[];
  compras: Compra[];
  promocoes: Promocao[];
  membros: Membro[];
  /** "autor|escopo" -> até quando viu os alertas */
  vistos: Map<string, string>;
  fotos: Map<string, { tipo: string; dados: Buffer }>;
  notas: Map<string, { tipo: TipoNota; dados: Buffer | null; url?: string }>;
  seq: { pedido: number; solicitacao: number; mov: number; compra: number };
}

function produtosDemo() {
  const base = new Map<string, { estoque: number; min: number }>();
  const produtos = demo.produtos.map((p) => {
    const slug = slugify(p.nome);
    base.set(slug, { estoque: p.estoque, min: p.min });
    return {
      id: slug,
      slug,
      nome: p.nome,
      marca: "marca" in p ? (p.marca ?? null) : null,
      sku: p.sku,
      ean: "ean" in p ? (p.ean ?? null) : null,
      categoria_id: p.c,
      volume_ml: p.volume_ml ?? null,
      teor_alcoolico: "abv" in p ? (p.abv ?? null) : null,
      embalagem: p.emb,
      vende_gelada: "gelada" in p ? !!p.gelada : false,
      retornavel: "retornavel" in p ? !!p.retornavel : false,
      preco: p.preco,
      preco_promocional: null as number | null,
      imagem_url: "img" in p ? (p.img ?? null) : null,
      // todas as fotos agora são próprias; o crédito só existe para imagem externa
      imagem_credito: ((p as { credito?: string }).credito ?? null) as string | null,
      imagem_credito_url: ((p as { credito_url?: string }).credito_url ?? null) as string | null,
      destaque: "destaque" in p ? !!p.destaque : false,
    };
  });
  return { produtos, base };
}

function lojaDemo(l: (typeof demo.lojas)[number]): Loja {
  return {
    id: l.slug,
    slug: l.slug,
    nome: l.nome,
    tipo: l.tipo === "matriz" ? "matriz" : "filial",
    whatsapp: l.whatsapp ?? null,
    chave_pix: "chave_pix" in l ? (l.chave_pix ?? null) : null,
    taxa_entrega: "taxa_entrega" in l ? Number(l.taxa_entrega) : demo.tenant.taxa_entrega,
    pedido_minimo: "pedido_minimo" in l ? Number(l.pedido_minimo) : demo.tenant.pedido_minimo,
    endereco: l.endereco as Endereco,
    ativo: true,
  };
}

// gerador determinístico para os dados de exemplo
function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
}

function criarBanco(): Banco {
  const { produtos, base } = produtosDemo();
  const lojas = demo.lojas.map(lojaDemo);
  const estoque = new Map<string, Map<string, { q: number; min: number }>>();
  for (const l of lojas) {
    const m = new Map<string, { q: number; min: number }>();
    for (const p of produtos) {
      const b = base.get(p.id)!;
      m.set(p.id, { q: saldoDemo(l.slug, l.tipo, p.id, b.estoque), min: l.tipo === "matriz" ? b.min * 4 : b.min });
    }
    estoque.set(l.id, m);
  }
  const db: Banco = { produtos, base, lojas, estoque, pedidos: [], solicitacoes: [], movs: [], compras: [], promocoes: [], membros: [], vistos: new Map(), fotos: new Map(), notas: new Map(), seq: { pedido: 1000, solicitacao: 100, mov: 1, compra: 500 } };

  // Equipe de exemplo
  const pessoa = (nome: string, email: string, papel: PapelEquipe, loja: string | null, dias: number, pendente = false): Membro => ({
    user_id: `u-${email.split("@")[0]}`,
    nome,
    email,
    papel,
    loja_id: loja,
    ativo: true,
    created_at: new Date(Date.now() - dias * 86400000).toISOString(),
    pendente,
  });
  db.membros.push(
    pessoa("Diretoria", "matriz@demo.suaadega24hrs.app", "admin_matriz", null, 90),
    pessoa("Renata Alves", "renata@suaadega24hrs.app", "admin_filial", "savassi", 80),
    pessoa("Lucas Prado", "lucas@suaadega24hrs.app", "vendedor", "savassi", 40),
    pessoa("Tiago Moura", "tiago@suaadega24hrs.app", "estoquista", "savassi", 25),
    pessoa("Paula Reis", "paula@suaadega24hrs.app", "admin_filial", "pampulha", 75),
    pessoa("Igor Santos", "igor@suaadega24hrs.app", "estoquista", "pampulha", 12),
    pessoa("Marcos Lima", "marcos@suaadega24hrs.app", "admin_filial", "centro", 70),
    pessoa("Bia Costa", "bia@suaadega24hrs.app", "vendedor", "centro", 3, true)
  );

  // Promoções de exemplo: lote de unidades com parte já vendida e prazo relativo a hoje
  const ontem = new Date(Date.now() - 86400000).toISOString();
  for (const [k, pr] of (demo.promocoes ?? []).entries()) {
    const prod = produtos.find((p) => p.nome === pr.produto);
    if (!prod) continue;
    db.promocoes.push({
      id: `pr${k + 1}`,
      produto_id: prod.id,
      produto: prod.nome,
      sku: prod.sku,
      preco_normal: prod.preco,
      preco: pr.preco,
      loja_id: pr.filial ?? null,
      quantidade: pr.quantidade,
      vendidas: pr.vendidas ?? 0,
      inicio: ontem,
      fim: pr.dias ? new Date(Date.now() + pr.dias * 86400000).toISOString() : null,
      encerrada_em: null,
      motivo_encerramento: null,
      created_at: ontem,
    });
  }

  // Histórico de exemplo: pedidos dos últimos 7 dias em cada filial
  const r = rng(42);
  const agora = Date.now();
  const filiais = lojas.filter((l) => l.tipo === "filial");
  const nomes = ["Ana", "Bruno", "Carla", "Diego", "Elisa", "Felipe", "Gabi", "Henrique", "Isabela", "João", "Larissa", "Marcos"];
  const formas: FormaPagamento[] = ["pix", "pix", "pix", "credito", "credito", "nupay"];
  for (let d = 6; d >= 0; d--) {
    for (const l of filiais) {
      const n = 3 + Math.floor(r() * (l.slug === "savassi" ? 9 : 6));
      for (let k = 0; k < n; k++) {
        const hora = d === 0 ? Math.min(new Date().getHours(), 23) * r() : 24 * r();
        const criado = new Date(agora - d * 86400000 - (d === 0 ? (new Date().getHours() - hora) * 3600000 : 0) + (d === 0 ? 0 : (hora - 12) * 3600000));
        const itens = Array.from({ length: 1 + Math.floor(r() * 3) }, () => {
          const p = produtos[Math.floor(r() * produtos.length)];
          return { produto_id: p.id, nome: p.nome, preco_unitario: p.preco_promocional ?? p.preco, quantidade: 1 + Math.floor(r() * 4), gelada: p.vende_gelada && r() > 0.4 };
        });
        const subtotal = itens.reduce((s, i) => s + i.preco_unitario * i.quantidade, 0);
        const entrega = r() > 0.35;
        const recente = d === 0 && k >= n - 3;
        // demonstração: todo pedido termina com sucesso (r() mantém a mesma sequência aleatória)
        const status = (recente ? (["confirmado", "em_preparo", "pronto"] as const)[k % 3] : (r(), "entregue")) as StatusPedido;
        const taxa = entrega ? l.taxa_entrega : 0;
        db.pedidos.push({
          id: `d${db.seq.pedido}`,
          numero: db.seq.pedido++,
          loja_id: l.id,
          canal: r() > 0.3 ? "site" : "app",
          status,
          status_pagamento: status === "cancelado" ? "expirado" : "pago",
          forma_pagamento: formas[Math.floor(r() * formas.length)],
          tipo_entrega: entrega ? "entrega" : "retirada",
          cliente_nome: nomes[Math.floor(r() * nomes.length)],
          cliente_telefone: "31 9" + String(Math.floor(10000000 + r() * 89999999)),
          endereco_entrega: entrega ? { logradouro: "Rua Exemplo", numero: String(10 + Math.floor(r() * 900)), bairro: l.endereco.bairro } : null,
          troco_para: null,
          subtotal: Math.round(subtotal * 100) / 100,
          taxa_entrega: taxa,
          total: Math.round((subtotal + taxa) * 100) / 100,
          observacao: null,
          pix_copia_cola: null,
          created_at: criado.toISOString(),
          pago_em: status === "cancelado" ? null : criado.toISOString(),
          expira_em: null,
          itens,
        });
      }
    }
  }
  db.pedidos.sort((a, b) => a.created_at.localeCompare(b.created_at));

  // Solicitações de exemplo
  const baixos = (loja: string, n: number) =>
    [...estoque.get(loja)!.entries()].filter(([, s]) => s.q <= s.min).slice(0, n).map(([id, s]) => ({ id, qtd: Math.max(6, s.min * 2 - s.q) }));
  const nova = (loja: string, itens: { id: string; qtd: number }[], status: Solicitacao["status"], horasAtras: number, obs: string | null) => {
    const criado = new Date(agora - horasAtras * 3600000).toISOString();
    db.solicitacoes.push({
      id: `s${db.seq.solicitacao}`,
      numero: db.seq.solicitacao++,
      loja_id: loja,
      status,
      observacao: obs,
      resposta: null,
      created_at: criado,
      enviada_em: status === "enviada" || status === "recebida" ? criado : null,
      recebida_em: status === "recebida" ? criado : null,
      itens: itens.map((i) => {
        const p = produtos.find((x) => x.id === i.id)!;
        return { produto_id: i.id, nome: p.nome, sku: p.sku, quantidade: i.qtd, enviada: status === "pendente" ? null : i.qtd };
      }),
    });
  };
  nova("centro", baixos("centro", 3), "recebida", 50, "Reposição semanal");
  nova("pampulha", baixos("pampulha", 2), "enviada", 5, "Fim de semana com jogo no Mineirão");
  nova("savassi", baixos("savassi", 4), "pendente", 1, "Acabando antes da sexta");

  // Compras locais de exemplo (com nota) e algumas perdas — o que a matriz acompanha
  const exemplo = (loja: string, horas: number, fornecedor: string, nota: string, itens: { id?: string; novo?: ProdutoNovo; q: number; custo: number }[]) => {
    const quando = new Date(agora - horas * 3600000).toISOString();
    const c = registrarCompraInterno(db, loja, { fornecedor, fornecedor_cnpj: null, numero_nota: nota, data_compra: quando.slice(0, 10), observacao: null, nota_tipo: "image/png" }, itens.map((i) => ({ produto_id: i.id, novo: i.novo, quantidade: i.q, custo_unitario: i.custo })), quando);
    db.notas.set(c.id, { tipo: "image/png", dados: null, url: "/demo/cupom-exemplo.png" });
  };
  const id = (nome: string) => produtos.find((p) => p.nome.startsWith(nome))?.id;
  exemplo("pampulha", 30, "Atacadão Pampulha", "000.482.117", [
    { id: id("Heineken Long Neck"), q: 24, custo: 5.2 },
    { id: id("Gelo"), q: 20, custo: 6.5 },
  ]);
  exemplo("savassi", 20, "Cervejaria Verace (venda direta)", "8841", [
    { novo: { nome: "Cerveja Artesanal Verace IPA 500ml", categoria_id: "cervejas", marca: "Verace", volume_ml: 500, teor_alcoolico: 6.5, embalagem: "garrafa", vende_gelada: true, preco: 26.9 }, q: 12, custo: 15 },
  ]);
  exemplo("centro", 6, "Supermercado BH", "CF-e 35261", [
    { id: id("Coca-Cola Lata"), q: 36, custo: 3.1 },
    { novo: { nome: "Amendoim Japonês Dori 150g", categoria_id: "snacks-chocolates", marca: "Dori", embalagem: "pacote", preco: 8.9 }, q: 20, custo: 4.4 },
  ]);
  const perda = (loja: string, nome: string, q: number, motivo: string, horas: number) => {
    const pid = id(nome);
    if (!pid) return;
    const s = estoque.get(loja)!.get(pid)!;
    const tira = Math.min(q, s.q);
    if (!tira) return;
    s.q -= tira;
    db.movs.unshift({ id: db.seq.mov++, loja_id: loja, produto_id: pid, tipo: "perda", quantidade: -tira, saldo_apos: s.q, observacao: motivo, created_at: new Date(agora - horas * 3600000).toISOString() });
  };
  perda("savassi", "Heineken Long Neck", 2, "Garrafas quebradas na descarga", 9);
  perda("pampulha", "Vinho", 1, "Rolha estourada", 26);
  db.movs.sort((a, b) => b.created_at.localeCompare(a.created_at));
  return db;
}

const g = globalThis as unknown as { __sa24demo?: Banco };

// Autor da ação em curso (as funções da demonstração são síncronas: não há intercalação entre requisições)
let autorAtual: string | null = null;
/** Executa uma ação da demonstração registrando quem a fez (para o sino não avisar a pessoa do que ela mesma fez) */
export function como<T>(autor: string, acao: () => T): T {
  autorAtual = autor;
  try {
    return acao();
  } finally {
    autorAtual = null;
  }
}
export const banco = () => (g.__sa24demo ??= criarBanco());
/** Volta a demonstração ao estado inicial */
export const reiniciar = () => {
  g.__sa24demo = criarBanco();
};

// ---------------------------------------------------------------------
// Leitura
// ---------------------------------------------------------------------
export function produtosDaLoja(lojaId: string, todos = false): Produto[] {
  const db = banco();
  const saldo = db.estoque.get(lojaId);
  const filial = db.lojas.find((l) => l.id === lojaId)?.tipo === "filial";
  return db.produtos.filter((p) => p.ativo !== false && (todos || !p.loja_exclusiva_id || p.loja_exclusiva_id === lojaId)).map((p) => {
    const s = saldo?.get(p.id);
    const promo = filial ? vigente(lojaId, p.id) : null;
    const promocao: PromocaoVigente | null = promo
      ? { id: promo.id, preco: promo.preco, quantidade: promo.quantidade, restantes: promo.quantidade - promo.vendidas, fim: promo.fim, loja_id: promo.loja_id }
      : null;
    return { ...p, preco_promocional: promocao?.preco ?? null, promocao, estoque: s?.q ?? 0, estoque_minimo: s?.min ?? 0 };
  });
}

// ---------------------------------------------------------------------
// Regras (espelho das funções SQL)
// ---------------------------------------------------------------------
function registrar(lojaId: string, produtoId: string, tipo: TipoMovimentacao, delta: number, obs: string | null, compraId: string | null = null, db: Banco = banco(), quando = new Date().toISOString()) {
  const m = db.estoque.get(lojaId)!;
  const s = m.get(produtoId) ?? { q: 0, min: 0 };
  if (s.q + delta < 0) throw new Error(`Saldo insuficiente de ${db.produtos.find((p) => p.id === produtoId)?.nome ?? "produto"}`);
  s.q += delta;
  m.set(produtoId, s);
  db.movs.unshift({ id: db.seq.mov++, loja_id: lojaId, produto_id: produtoId, tipo, quantidade: delta, saldo_apos: s.q, observacao: obs, created_at: quando, compra_id: compraId, autor: autorAtual });
  return s.q;
}

export function movimentar(lojaId: string, produtoId: string, tipo: "entrada" | "saida" | "perda" | "ajuste", quantidade: number, obs: string | null) {
  const loja = banco().lojas.find((l) => l.id === lojaId);
  if (tipo === "entrada" && loja?.tipo !== "matriz") throw new Error("Entrada de mercadoria na filial é pela compra com nota fiscal");
  if (tipo !== "entrada" && (obs ?? "").trim().length < 3) throw new Error("Informe o motivo");
  const delta = tipo === "entrada" ? Math.abs(quantidade) : tipo === "ajuste" ? quantidade : -Math.abs(quantidade);
  return registrar(lojaId, produtoId, tipo, delta, obs);
}

export function definirMinimo(lojaId: string, produtoId: string, minimo: number) {
  const s = banco().estoque.get(lojaId)?.get(produtoId);
  if (s) s.min = minimo;
}

export function solicitar(lojaId: string, itens: { produto_id: string; quantidade: number }[], obs: string | null) {
  const db = banco();
  const loja = db.lojas.find((l) => l.id === lojaId);
  if (!loja || loja.tipo === "matriz") throw new Error("Só filiais solicitam reposição");
  const agrupado = new Map<string, number>();
  for (const i of itens) agrupado.set(i.produto_id, (agrupado.get(i.produto_id) ?? 0) + i.quantidade);
  const s: Solicitacao = {
    id: `s${db.seq.solicitacao}`,
    numero: db.seq.solicitacao++,
    loja_id: lojaId,
    status: "pendente",
    observacao: obs,
    resposta: null,
    created_at: new Date().toISOString(),
    enviada_em: null,
    recebida_em: null,
    autores: { pedido: autorAtual },
    itens: [...agrupado].map(([id, q]) => {
      const p = db.produtos.find((x) => x.id === id);
      if (!p) throw new Error("Produto inválido");
      return { produto_id: id, nome: p.nome, sku: p.sku, quantidade: q, enviada: null };
    }),
  };
  db.solicitacoes.push(s);
  return s.id;
}

const matriz = () => banco().lojas.find((l) => l.tipo === "matriz")!;
const acharSolicitacao = (id: string) => {
  const s = banco().solicitacoes.find((x) => x.id === id);
  if (!s) throw new Error("Solicitação não encontrada");
  return s;
};

export function enviar(id: string, enviadas: Record<string, number> | null, resposta: string | null) {
  const s = acharSolicitacao(id);
  if (s.status !== "pendente") throw new Error("Solicitação já respondida");
  const m = matriz();
  const plano = s.itens.map((i) => ({ i, q: enviadas ? Math.max(0, Math.floor(enviadas[i.produto_id] ?? 0)) : i.quantidade }));
  for (const { i, q } of plano) {
    if ((banco().estoque.get(m.id)!.get(i.produto_id)?.q ?? 0) < q) throw new Error(`Matriz sem saldo de ${i.nome}`);
  }
  for (const { i, q } of plano) {
    i.enviada = q;
    if (q > 0) registrar(m.id, i.produto_id, "transferencia", -q, `Envio para filial — solicitação #${s.numero}`);
  }
  s.status = "enviada";
  s.enviada_em = new Date().toISOString();
  s.autores = { ...s.autores, envio: autorAtual };
  s.resposta = resposta;
}

export function recusar(id: string, resposta: string | null, pelaMatriz: boolean) {
  const s = acharSolicitacao(id);
  if (s.status !== "pendente") throw new Error("Solicitação já respondida");
  s.status = pelaMatriz ? "recusada" : "cancelada";
  s.resposta = resposta;
}

export function receber(id: string) {
  const s = acharSolicitacao(id);
  if (s.status !== "enviada") throw new Error("Solicitação não está em trânsito");
  for (const i of s.itens) if (i.enviada) registrar(s.loja_id, i.produto_id, "transferencia", i.enviada, `Recebido da matriz — solicitação #${s.numero}`);
  s.status = "recebida";
  s.recebida_em = new Date().toISOString();
  s.autores = { ...s.autores, recebimento: autorAtual };
}

/** Promoção valendo agora para o produto nesta filial (a de menor preço entre a da filial e a da rede) */
export function vigente(lojaId: string, produtoId: string): Promocao | null {
  const agora = new Date().toISOString();
  return (
    banco()
      .promocoes.filter((p) => p.produto_id === produtoId && (!p.loja_id || p.loja_id === lojaId) && promocaoAtiva(p, agora))
      .sort((x, y) => x.preco - y.preco || (x.loja_id ? -1 : 1))[0] ?? null
  );
}

type ItemBruto = { produto_id: string; quantidade: number; gelada: boolean };

/** Cria o pedido aplicando a promoção só nas unidades que restam no lote (espelho do criar_pedido) */
export function novoPedido(
  p: Omit<Pedido, "id" | "numero" | "created_at" | "pago_em" | "itens" | "subtotal" | "total">,
  brutos: ItemBruto[],
  pedidoMinimo: number | null
) {
  const db = banco();
  const itens: Pedido["itens"] = [];
  const reservas: { promo: Promocao; q: number }[] = [];
  for (const i of brutos) {
    const prod = db.produtos.find((x) => x.id === i.produto_id && (!x.loja_exclusiva_id || x.loja_exclusiva_id === p.loja_id));
    if (!prod) throw new Error("Produto indisponível.");
    const s = db.estoque.get(p.loja_id)?.get(prod.id);
    if (!s || s.q < i.quantidade) throw new Error(`Estoque insuficiente para ${prod.nome} nesta filial`);
    const gelada = i.gelada && prod.vende_gelada;
    const promo = vigente(p.loja_id, prod.id);
    const qPromo = promo ? Math.min(i.quantidade, promo.quantidade - promo.vendidas) : 0;
    if (promo && qPromo > 0) {
      itens.push({ produto_id: prod.id, nome: prod.nome, preco_unitario: promo.preco, quantidade: qPromo, gelada, promocao_id: promo.id });
      reservas.push({ promo, q: qPromo });
    }
    if (i.quantidade > qPromo) itens.push({ produto_id: prod.id, nome: prod.nome, preco_unitario: prod.preco, quantidade: i.quantidade - qPromo, gelada });
  }
  const subtotal = Math.round(itens.reduce((t, i) => t + i.preco_unitario * i.quantidade, 0) * 100) / 100;
  if (pedidoMinimo != null && subtotal < pedidoMinimo) throw new Error(`Pedido mínimo de R$ ${pedidoMinimo.toFixed(2).replace(".", ",")}`);

  const pedido: Pedido = { ...p, itens, subtotal, total: Math.round((subtotal + p.taxa_entrega) * 100) / 100, id: `d${db.seq.pedido}`, numero: db.seq.pedido++, created_at: new Date().toISOString(), pago_em: null };
  for (const i of brutos) registrar(p.loja_id, i.produto_id, "venda", -i.quantidade, `Pedido #${pedido.numero}`);
  for (const { promo, q } of reservas) {
    promo.vendidas += q;
    if (promo.vendidas >= promo.quantidade) {
      promo.encerrada_em = new Date().toISOString();
      promo.motivo_encerramento = "esgotada";
    }
  }
  db.pedidos.push(pedido);
  return pedido;
}

/** Devolve ao lote as unidades promocionais de um pedido cancelado (reabre a promoção se tinha esgotado) */
function devolverPromocoes(p: Pedido) {
  const agora = new Date().toISOString();
  for (const i of p.itens) {
    const promo = i.promocao_id && banco().promocoes.find((x) => x.id === i.promocao_id);
    if (!promo) continue;
    promo.vendidas = Math.max(0, promo.vendidas - i.quantidade);
    if (promo.motivo_encerramento === "esgotada" && (!promo.fim || promo.fim > agora)) {
      const outraAberta = banco().promocoes.some((x) => x !== promo && x.produto_id === promo.produto_id && x.loja_id === promo.loja_id && !x.encerrada_em);
      if (!outraAberta) {
        promo.encerrada_em = null;
        promo.motivo_encerramento = null;
      }
    }
  }
}

export function criarPromocao(d: { produto_id: string; loja_id: string | null; preco: number; quantidade: number; fim: string | null }) {
  const db = banco();
  const prod = db.produtos.find((x) => x.id === d.produto_id);
  if (!prod) throw new Error("Produto não encontrado");
  if (!(d.preco > 0) || d.preco >= prod.preco) throw new Error(`O preço promocional precisa ser menor que o preço normal (R$ ${prod.preco.toFixed(2).replace(".", ",")})`);
  if (!Number.isInteger(d.quantidade) || d.quantidade <= 0) throw new Error("Informe quantas unidades entram na promoção");
  const agora = new Date().toISOString();
  if (d.fim && d.fim <= agora) throw new Error("A data de fim precisa ser no futuro");
  for (const x of db.promocoes)
    if (x.produto_id === d.produto_id && x.loja_id === d.loja_id && !x.encerrada_em) {
      x.encerrada_em = agora;
      x.motivo_encerramento = "substituida";
    }
  const nova: Promocao = {
    id: `pr${Date.now()}`,
    produto_id: prod.id,
    produto: prod.nome,
    sku: prod.sku,
    preco_normal: prod.preco,
    preco: Math.round(d.preco * 100) / 100,
    loja_id: d.loja_id,
    quantidade: d.quantidade,
    vendidas: 0,
    inicio: agora,
    fim: d.fim,
    encerrada_em: null,
    motivo_encerramento: null,
    created_at: agora,
  };
  db.promocoes.push(nova);
  return nova;
}

export function encerrarPromocao(id: string) {
  const promo = banco().promocoes.find((x) => x.id === id);
  if (!promo) throw new Error("Promoção não encontrada");
  if (!promo.encerrada_em) {
    promo.encerrada_em = new Date().toISOString();
    promo.motivo_encerramento = "manual";
  }
  return promo;
}

export function pagar(id: string, aprovado: boolean) {
  const p = banco().pedidos.find((x) => x.id === id);
  if (!p) throw new Error("Pedido não encontrado");
  if (p.status_pagamento !== "aguardando") return p;
  if (aprovado) {
    p.status_pagamento = "pago";
    p.status = "confirmado";
    p.pago_em = new Date().toISOString();
  } else {
    for (const i of p.itens) registrar(p.loja_id, i.produto_id, "estorno", i.quantidade, "Pagamento não aprovado");
    devolverPromocoes(p);
    p.status_pagamento = "recusado";
    p.status = "cancelado";
  }
  return p;
}

export function mudarStatus(id: string, de: StatusPedido, para: StatusPedido) {
  const p = banco().pedidos.find((x) => x.id === id);
  if (!p || p.status !== de) throw new Error("O pedido mudou; atualize a tela");
  if (para === "cancelado") {
    if (["entregue", "cancelado"].includes(p.status)) throw new Error("Pedido já finalizado");
    for (const i of p.itens) registrar(p.loja_id, i.produto_id, "estorno", i.quantidade, `Cancelamento #${p.numero}`);
    devolverPromocoes(p);
    if (p.status_pagamento === "pago") p.status_pagamento = "estornado";
  }
  p.status = para;
}

export function cadastrarLoja(l: Omit<Loja, "id" | "ativo" | "tipo">) {
  const db = banco();
  if (db.lojas.some((x) => x.slug === l.slug)) throw new Error("Já existe uma filial com esse endereço de loja");
  const loja: Loja = { ...l, id: l.slug, tipo: "filial", ativo: true };
  db.lojas.push(loja);
  db.estoque.set(loja.id, new Map(db.produtos.map((p) => [p.id, { q: 0, min: db.base.get(p.id)?.min ?? 0 }])));
  return loja;
}

export function atualizarLoja(id: string, dados: Partial<Omit<Loja, "id" | "tipo" | "slug">>) {
  const l = banco().lojas.find((x) => x.id === id);
  if (!l) throw new Error("Filial não encontrada");
  Object.assign(l, dados);
}

// ---------------------------------------------------------------------
// Compras locais (sempre com nota)
// ---------------------------------------------------------------------
type DadosCompra = Pick<Compra, "fornecedor" | "fornecedor_cnpj" | "numero_nota" | "data_compra" | "observacao" | "nota_tipo">;
type ItemEntrada = { produto_id?: string; novo?: ProdutoNovo; quantidade: number; custo_unitario: number };

function registrarCompraInterno(db: Banco, lojaId: string, d: DadosCompra, itens: ItemEntrada[], quando = new Date().toISOString()) {
  const loja = db.lojas.find((l) => l.id === lojaId);
  if (!loja) throw new Error("Filial não encontrada");
  if (!itens.length) throw new Error("Compra sem itens");
  const compra: Compra = { ...d, id: `c${db.seq.compra}`, numero: db.seq.compra++, loja_id: lojaId, valor_total: 0, created_at: quando, autor: autorAtual, itens: [] };
  for (const i of itens) {
    let pid = i.produto_id;
    let novo = false;
    if (i.novo) {
      const slug = `${slugify(i.novo.nome)}-${loja.slug}`;
      if (db.produtos.some((p) => p.id === slug)) throw new Error(`Já existe "${i.novo.nome}" nesta filial`);
      const n = db.produtos.filter((p) => p.loja_exclusiva_id === lojaId).length + 1;
      db.produtos.push({
        id: slug,
        slug,
        nome: i.novo.nome.trim(),
        marca: i.novo.marca || null,
        sku: `LOC-${loja.slug.slice(0, 3).toUpperCase()}-${String(n).padStart(3, "0")}`,
        ean: i.novo.ean || null,
        categoria_id: i.novo.categoria_id,
        volume_ml: i.novo.volume_ml ?? null,
        teor_alcoolico: i.novo.teor_alcoolico ?? null,
        embalagem: i.novo.embalagem || null,
        vende_gelada: !!i.novo.vende_gelada,
        retornavel: false,
        preco: i.novo.preco,
        preco_promocional: null,
        imagem_url: null,
        imagem_credito: null,
        imagem_credito_url: null,
        destaque: false,
        loja_exclusiva_id: lojaId,
      });
      for (const [lid, m] of db.estoque) m.set(slug, { q: 0, min: lid === lojaId ? Math.max(2, Math.round(i.quantidade / 3)) : 0 });
      pid = slug;
      novo = true;
    }
    const p = db.produtos.find((x) => x.id === pid && (!x.loja_exclusiva_id || x.loja_exclusiva_id === lojaId));
    if (!p) throw new Error("Produto inválido");
    registrar(lojaId, p.id, "entrada", i.quantidade, `Compra local #${compra.numero} — ${d.fornecedor}`, compra.id, db, quando);
    compra.itens.push({ produto_id: p.id, nome: p.nome, quantidade: i.quantidade, custo_unitario: i.custo_unitario, produto_novo: novo });
    compra.valor_total += i.quantidade * i.custo_unitario;
  }
  compra.valor_total = Math.round(compra.valor_total * 100) / 100;
  db.compras.push(compra);
  return compra;
}

export function registrarCompra(lojaId: string, d: DadosCompra, itens: ItemEntrada[], arquivo: Buffer) {
  const db = banco();
  const c = registrarCompraInterno(db, lojaId, d, itens);
  db.notas.set(c.id, { tipo: d.nota_tipo, dados: arquivo });
  return c;
}

export function incluirNaRede(produtoId: string) {
  const p = banco().produtos.find((x) => x.id === produtoId);
  if (!p) throw new Error("Produto não encontrado");
  p.loja_exclusiva_id = null;
}

// ---------------------------------------------------------------------
// Catálogo da rede (matriz)
// ---------------------------------------------------------------------
export type DadosProduto = {
  nome: string;
  categoria_id: string;
  marca: string | null;
  sku: string | null;
  ean: string | null;
  volume_ml: number | null;
  teor_alcoolico: number | null;
  embalagem: string | null;
  vende_gelada: boolean;
  destaque: boolean;
  preco: number;
};

export function salvarProduto(id: string | null, d: DadosProduto, foto: { tipo: string; dados: Buffer } | null) {
  const db = banco();
  if (d.sku && db.produtos.some((p) => p.sku === d.sku && p.id !== id)) throw new Error(`O SKU ${d.sku} já está em uso`);
  if (d.ean && db.produtos.some((p) => p.ean === d.ean && p.id !== id)) throw new Error(`O código de barras ${d.ean} já está em uso`);
  let prod = id ? db.produtos.find((p) => p.id === id) : undefined;
  if (id && !prod) throw new Error("Produto não encontrado");
  if (!prod) {
    const slug = slugify(d.nome);
    if (db.produtos.some((p) => p.id === slug)) throw new Error("Já existe um produto com esse nome");
    prod = { id: slug, slug, preco_promocional: null, retornavel: false, imagem_url: null, imagem_credito: null, imagem_credito_url: null, loja_exclusiva_id: null, ativo: true, ...d };
    db.produtos.push(prod);
    for (const m of db.estoque.values()) m.set(slug, { q: 0, min: 0 });
  } else Object.assign(prod, d);
  if (foto) {
    db.fotos.set(prod.id, foto);
    prod.imagem_url = `/api/fotos/${prod.id}?v=${Date.now()}`;
    prod.imagem_credito = null;
    prod.imagem_credito_url = null;
  }
  return prod;
}

export function alternarProduto(id: string, ativo: boolean) {
  const p = banco().produtos.find((x) => x.id === id);
  if (!p) throw new Error("Produto não encontrado");
  p.ativo = ativo;
}

// ---------------------------------------------------------------------
// Equipe
// ---------------------------------------------------------------------
export function convidar(m: Omit<Membro, "user_id" | "ativo" | "created_at" | "pendente">) {
  const db = banco();
  if (m.email && db.membros.some((x) => x.email?.toLowerCase() === m.email!.toLowerCase())) throw new Error("Já existe alguém com esse e-mail na equipe");
  const novo: Membro = { ...m, user_id: `u-${Date.now()}`, ativo: true, created_at: new Date().toISOString(), pendente: true };
  db.membros.push(novo);
  return novo;
}

export function atualizarMembro(userId: string, d: Partial<Pick<Membro, "papel" | "loja_id" | "ativo" | "nome">>) {
  const m = banco().membros.find((x) => x.user_id === userId);
  if (!m) throw new Error("Funcionário não encontrado");
  Object.assign(m, d);
}
