// Testes do modelo documental (NoSQL em JSONB): ficha flexível dos produtos e log de eventos dos pedidos.
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { randomUUID } from "node:crypto";
import { como, conectar, item, loja, prepararBanco, produtoCom, vender } from "./_banco.mjs";

let db;
before(async () => {
  await prepararBanco();
  db = await conectar();
});
after(() => db?.end());

const porFicha = async (filtro, categoria = null) =>
  (await db.query("select slug from produtos_por_ficha('loja-modelo', $1::jsonb, $2) order by slug", [JSON.stringify(filtro), categoria])).rows.map((r) => r.slug);

describe("Ficha do produto (documento)", () => {
  test("todo produto ativo do catálogo tem uma ficha documental", async () => {
    const { rows } = await db.query("select count(*)::int as sem from produtos where ativo and ficha = '{}'::jsonb");
    assert.equal(rows[0].sem, 0);
  });

  test("cada categoria guarda campos diferentes, sem colunas vazias", async () => {
    const chaves = async (cat) =>
      (await db.query(
        `select distinct k from produtos p join categorias c on c.id = p.categoria_id, jsonb_object_keys(p.ficha) k where c.slug = $1`,
        [cat],
      )).rows.map((r) => r.k);
    const vinho = await chaves("vinhos");
    const cerveja = await chaves("cervejas");
    assert.ok(vinho.includes("uvas") && vinho.includes("pais"));
    assert.ok(cerveja.includes("estilo") && cerveja.includes("amargor"));
    assert.ok(!cerveja.includes("uvas"), "cerveja não carrega campos de vinho");
  });

  test("busca por conteúdo do documento (operador @>)", async () => {
    const argentinos = await porFicha({ pais: "Argentina" }, "vinhos");
    assert.deepEqual(argentinos, ["alamos-malbec-750ml", "trapiche-malbec-750ml"]);
    // conteúdo dentro de lista: vinhos que levam Merlot
    const merlot = await porFicha({ uvas: ["Merlot"] });
    assert.ok(merlot.length >= 3 && merlot.every((s) => /merlot/.test(s)));
    // booleano: energéticos sem açúcar
    const zero = await porFicha({ sem_acucar: true }, "energeticos");
    assert.ok(zero.includes("red-bull-sugarfree-250ml"));
    assert.ok(!zero.includes("red-bull-250ml"));
  });

  test("a busca por documento usa o índice GIN", async () => {
    await db.query("begin");
    try {
      await db.query("set local enable_seqscan = off");
      const { rows } = await db.query(`explain select id from produtos where ficha @> '{"pais":"Chile"}'`);
      assert.match(rows.map((r) => r["QUERY PLAN"]).join("\n"), /produtos_ficha_gin/);
    } finally {
      await db.query("rollback");
    }
  });

  test("facetas agregam os valores da ficha e desenrolam as listas", async () => {
    const { rows } = await db.query("select chave, valor, total::int from facetas_ficha('loja-modelo', 'vinhos')");
    const de = (chave, valor) => rows.find((r) => r.chave === chave && r.valor === valor)?.total ?? 0;
    assert.equal(de("pais", "Argentina"), 2);
    assert.ok(de("tipo", "tinto") >= 10);
    assert.ok(de("uvas", "Cabernet Sauvignon") >= 5, "cada uva da lista conta separado");
  });

  test("um campo novo entra sem migração (esquema flexível)", async () => {
    await db.query("begin");
    try {
      await db.query(`update produtos set ficha = ficha || '{"premiacao":"Ouro 2025"}' where slug = 'alamos-malbec-750ml'`);
      assert.deepEqual(await porFicha({ premiacao: "Ouro 2025" }), ["alamos-malbec-750ml"]);
    } finally {
      await db.query("rollback");
    }
  });

  test("a ficha precisa ser um objeto: lista ou texto são recusados", async () => {
    await assert.rejects(db.query(`update produtos set ficha = '["x"]' where slug = 'alamos-malbec-750ml'`), /produtos_ficha_objeto/);
  });

  test("o visitante anônimo consulta a ficha pela API pública", async () => {
    await como(db, { papel: "anon" }, async () => {
      const { rows } = await db.query(`select count(*)::int as n from produtos_por_ficha('loja-modelo', '{"tipo":"espumante"}')`);
      assert.ok(rows[0].n >= 3);
    });
  });
});

describe("Log de eventos (coleção de documentos)", () => {
  test("cada pedido gera um documento com o retrato do pedido e seus itens", async () => {
    const savassi = await loja(db, "savassi");
    const p = await produtoCom(db, savassi.id);
    const pedido = await vender(db, "savassi", [item(p, 2)]);
    const { rows } = await db.query("select tipo, documento from eventos where documento @> $1::jsonb", [JSON.stringify({ pedido: pedido.pedido_id })]);
    assert.equal(rows.length, 1);
    assert.equal(rows[0].tipo, "pedido.criado");
    assert.equal(rows[0].documento.status, "pendente");
    assert.equal(Number(rows[0].documento.total), Number(pedido.total), "o documento traz o total final do pedido");
    assert.deepEqual(rows[0].documento.itens.map((i) => [i.produto, i.quantidade]), [[p.id, 2]]);
  });

  test("mudança de status gera novo documento com o status anterior", async () => {
    const savassi = await loja(db, "savassi");
    const pedido = await vender(db, "savassi", [item(await produtoCom(db, savassi.id), 1)]);
    await db.query("update pedidos set status = 'confirmado' where id = $1", [pedido.pedido_id]);
    const { rows } = await db.query(
      "select documento->>'status_anterior' as de, documento->>'status' as para from eventos where tipo = 'pedido.status' and documento @> $1::jsonb",
      [JSON.stringify({ pedido: pedido.pedido_id })],
    );
    assert.deepEqual(rows, [{ de: "pendente", para: "confirmado" }]);
  });

  test("eventos seguem o isolamento entre filiais e não são graváveis pela API", async () => {
    const pampulha = await loja(db, "pampulha");
    await vender(db, "pampulha", [item(await produtoCom(db, pampulha.id), 1)]);
    const savassi = await loja(db, "savassi");
    const id = randomUUID();
    const tenant = (await db.query("select id from tenants where slug = 'loja-modelo'")).rows[0].id;
    await db.query("insert into auth.users (id, email) values ($1, $2)", [id, `${id}@teste.dev`]);
    await db.query("insert into membros (user_id, tenant_id, papel, nome, loja_id) values ($1, $2, 'gerente', 'Teste', $3)", [id, tenant, savassi.id]);
    await como(db, { usuario: id }, async () => {
      const { rows } = await db.query("select count(*) filter (where loja_id = $1)::int as dela, count(*) filter (where loja_id = $2)::int as outra from eventos", [savassi.id, pampulha.id]);
      assert.ok(rows[0].dela > 0);
      assert.equal(rows[0].outra, 0);
    });
    await como(db, { papel: "anon" }, async () => {
      assert.equal((await db.query("select count(*)::int as n from eventos")).rows[0].n, 0);
      await assert.rejects(db.query("insert into eventos (tenant_id, tipo, documento) values ($1, 'falso', '{}')", [tenant]), /permission denied/);
    });
  });
});
