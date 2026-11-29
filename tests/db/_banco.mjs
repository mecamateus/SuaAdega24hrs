// Sobe um banco de teste do zero: bootstrap (o que o Supabase fornece) + as 8 migrações + o seed do catálogo.
// Conexão pelas variáveis padrão do Postgres (PGHOST, PGPORT, PGUSER, PGPASSWORD).
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import pg from "pg";

const RAIZ = join(import.meta.dirname, "..", "..");
const NOME = process.env.BANCO_TESTE ?? "sa24_teste";

export async function prepararBanco() {
  const admin = new pg.Client({ database: "postgres" });
  await admin.connect();
  await admin.query(`drop database if exists ${NOME} with (force)`);
  await admin.query(`create database ${NOME}`);
  await admin.end();

  const db = await conectar();
  const arquivos = [
    join(RAIZ, "tests/db/bootstrap.sql"),
    ...readdirSync(join(RAIZ, "supabase/migrations")).sort().map((f) => join(RAIZ, "supabase/migrations", f)),
    join(RAIZ, "supabase/seed.sql"),
  ];
  for (const f of arquivos) await db.query(readFileSync(f, "utf8"));
  // o seed traz o catálogo com saldo zero; os testes partem de 50 unidades em cada loja
  await db.query("update estoque set quantidade = 50");
  await db.end();
}

export async function conectar() {
  const c = new pg.Client({ database: NOME });
  await c.connect();
  return c;
}

/** Executa `fn` dentro de uma transação, como um usuário da API (papel + JWT), e desfaz tudo no fim. */
export async function como(db, { papel = "authenticated", usuario = null } = {}, fn) {
  await db.query("begin");
  try {
    await db.query(`set local role ${papel}`);
    if (usuario) await db.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify({ sub: usuario, role: papel })]);
    return await fn();
  } finally {
    await db.query("rollback");
  }
}

export const loja = async (db, slug) => (await db.query("select * from lojas where slug = $1", [slug])).rows[0];

/** Produto com estoque na filial e preço mínimo dado (para passar do pedido mínimo com 1 unidade). */
export async function produtoCom(db, lojaId, precoMin = 40) {
  const { rows } = await db.query(
    `select p.*, e.quantidade as saldo from produtos p join estoque e on e.produto_id = p.id
      where e.loja_id = $1 and e.quantidade >= 5 and p.preco >= $2 and p.ativo
      order by p.preco limit 1`,
    [lojaId, precoMin],
  );
  // encerra promoções do produto para o teste enxergar o preço cheio
  await db.query("update promocoes set encerrada_em = now(), motivo_encerramento = 'manual' where produto_id = $1 and encerrada_em is null", [rows[0].id]);
  return rows[0];
}

export const item = (produto, quantidade = 1, extra = {}) => ({ produto_id: produto.id, quantidade, gelada: false, ...extra });

export async function vender(db, lojaSlug, itens, opcoes = {}) {
  const { rows } = await db.query(
    "select * from criar_pedido($1, $2, $3::canal_venda, $4::jsonb, $5::forma_pagamento)",
    ["loja-modelo", lojaSlug, opcoes.canal ?? "site", JSON.stringify(itens), opcoes.forma ?? "pix"],
  );
  return rows[0];
}
