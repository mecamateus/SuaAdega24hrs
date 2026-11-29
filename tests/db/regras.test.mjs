// Testes das regras de negócio que vivem no Postgres (funções SQL + Row Level Security).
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

describe("Venda", () => {
  test("venda online baixa o estoque da filial e registra a movimentação", async () => {
    const savassi = await loja(db, "savassi");
    const p = await produtoCom(db, savassi.id);
    const pedido = await vender(db, "savassi", [item(p, 2)]);
    const saldo = (await db.query("select quantidade from estoque where loja_id = $1 and produto_id = $2", [savassi.id, p.id])).rows[0].quantidade;
    assert.equal(saldo, p.saldo - 2);
    const mov = await db.query("select tipo, quantidade from movimentacoes_estoque where pedido_id = $1", [pedido.pedido_id]);
    assert.deepEqual(mov.rows, [{ tipo: "venda", quantidade: -2 }]);
  });

  test("o preço do pedido vem do catálogo, nunca do navegador", async () => {
    const savassi = await loja(db, "savassi");
    const p = await produtoCom(db, savassi.id);
    // cliente malicioso tenta mandar o próprio preço
    const pedido = await vender(db, "savassi", [item(p, 1, { preco: 0.01, preco_unitario: 0.01 })]);
    const { rows } = await db.query("select preco_unitario from itens_pedido where pedido_id = $1", [pedido.pedido_id]);
    assert.equal(Number(rows[0].preco_unitario), Number(p.preco));
  });

  test("a matriz não vende online", async () => {
    const matriz = await loja(db, "matriz");
    const p = (await db.query("select * from produtos where ativo limit 1")).rows[0];
    await assert.rejects(vender(db, "matriz", [item(p, 1)]), /matriz não vende online/);
    assert.ok(matriz);
  });

  test("pedido online abaixo do mínimo é recusado", async () => {
    const savassi = await loja(db, "savassi");
    const barato = (await db.query(
      "select p.* from produtos p join estoque e on e.produto_id = p.id where e.loja_id = $1 and e.quantidade > 0 and p.preco < 10 limit 1",
      [savassi.id],
    )).rows[0];
    await assert.rejects(vender(db, "savassi", [item(barato, 1)]), /Pedido mínimo/);
  });
});

describe("Concorrência", () => {
  test("duas vendas simultâneas do último item: só uma passa", async () => {
    const savassi = await loja(db, "savassi");
    const p = await produtoCom(db, savassi.id);
    await db.query("update estoque set quantidade = 1 where loja_id = $1 and produto_id = $2", [savassi.id, p.id]);

    const [a, b] = [await conectar(), await conectar()];
    try {
      await a.query("begin");
      await b.query("begin");
      await vender(a, "savassi", [item(p, 1)]); // A levou o último, mas ainda não confirmou
      const tentativaB = vender(b, "savassi", [item(p, 1)]); // B fica esperando a linha travada por A
      await a.query("commit");
      await assert.rejects(tentativaB, /Estoque insuficiente/);
      await b.query("rollback");
    } finally {
      await a.end();
      await b.end();
    }
    const saldo = (await db.query("select quantidade from estoque where loja_id = $1 and produto_id = $2", [savassi.id, p.id])).rows[0].quantidade;
    assert.equal(saldo, 0); // nunca negativo
  });
});

describe("Promoções", () => {
  test("lote promocional: o excedente sai pelo preço cheio e a promoção encerra ao esgotar", async () => {
    const savassi = await loja(db, "savassi");
    const p = await produtoCom(db, savassi.id);
    const promo = Number(p.preco) - 5;
    const { rows } = await db.query(
      "insert into promocoes (tenant_id, produto_id, loja_id, preco, quantidade) values ($1, $2, $3, $4, 2) returning id",
      [p.tenant_id, p.id, savassi.id, promo],
    );
    const pedido = await vender(db, "savassi", [item(p, 3)]);
    const itens = await db.query("select preco_unitario::float as preco, quantidade from itens_pedido where pedido_id = $1 order by preco_unitario", [pedido.pedido_id]);
    assert.deepEqual(itens.rows, [
      { preco: promo, quantidade: 2 },
      { preco: Number(p.preco), quantidade: 1 },
    ]);
    const fim = (await db.query("select vendidas, motivo_encerramento from promocoes where id = $1", [rows[0].id])).rows[0];
    assert.deepEqual(fim, { vendidas: 2, motivo_encerramento: "esgotada" });
  });
});

describe("Pagamento", () => {
  test("Pix não pago expira e devolve o estoque sozinho", async () => {
    const savassi = await loja(db, "savassi");
    const p = await produtoCom(db, savassi.id);
    const pedido = await vender(db, "savassi", [item(p, 1)]);
    await db.query("update pedidos set expira_em = now() - interval '1 minute' where id = $1", [pedido.pedido_id]);
    await db.query("select expirar_pagamentos()");
    const st = (await db.query("select status_pagamento from pedidos where id = $1", [pedido.pedido_id])).rows[0].status_pagamento;
    const saldo = (await db.query("select quantidade from estoque where loja_id = $1 and produto_id = $2", [savassi.id, p.id])).rows[0].quantidade;
    assert.equal(st, "expirado");
    assert.equal(saldo, p.saldo);
  });

  test("só o servidor confirma pagamento: o navegador não consegue chamar registrar_pagamento", async () => {
    for (const papel of ["anon", "authenticated"]) {
      await como(db, { papel }, async () => {
        await assert.rejects(db.query("select registrar_pagamento(gen_random_uuid(), 'x', 'x', true)"), /permission denied/);
      });
    }
  });

  test("rotinas internas (expirar Pix, encerrar promoções) não são chamáveis pela API", async () => {
    for (const fn of ["expirar_pagamentos()", "encerrar_promocoes_vencidas()", "devolver_promocoes(gen_random_uuid())"]) {
      for (const papel of ["anon", "authenticated"]) {
        await como(db, { papel }, async () => {
          await assert.rejects(db.query(`select ${fn}`), /permission denied/, `${papel} conseguiu executar ${fn}`);
        });
      }
    }
  });
});

describe("Isolamento entre filiais (RLS)", () => {
  async function gerente(lojaSlug, papel = "gerente") {
    const id = randomUUID();
    const l = lojaSlug ? await loja(db, lojaSlug) : null;
    const tenant = (await db.query("select id from tenants where slug = 'loja-modelo'")).rows[0].id;
    await db.query("insert into auth.users (id, email) values ($1, $2)", [id, `${id}@teste.dev`]);
    await db.query("insert into membros (user_id, tenant_id, papel, nome, loja_id) values ($1, $2, $3, 'Teste', $4)", [id, tenant, papel, l?.id ?? null]);
    return id;
  }

  test("o gerente da Savassi não enxerga pedidos da Pampulha", async () => {
    const [savassi, pampulha] = [await loja(db, "savassi"), await loja(db, "pampulha")];
    await vender(db, "pampulha", [item(await produtoCom(db, pampulha.id), 1)]);
    const usuario = await gerente("savassi");
    await como(db, { usuario }, async () => {
      const ver = async (id) => Number((await db.query("select count(*) from pedidos where loja_id = $1", [id])).rows[0].count);
      assert.ok((await ver(savassi.id)) > 0);
      assert.equal(await ver(pampulha.id), 0);
    });
  });

  test("o admin da matriz enxerga as filiais da rede", async () => {
    const usuario = await gerente(null, "admin_matriz");
    await como(db, { usuario }, async () => {
      const { rows } = await db.query("select count(distinct loja_id)::int as n from pedidos");
      assert.ok(rows[0].n >= 2);
    });
  });

  test("um visitante anônimo não lê pedidos de ninguém", async () => {
    await como(db, { papel: "anon" }, async () => {
      const { rows } = await db.query("select count(*)::int as n from pedidos");
      assert.equal(rows[0].n, 0);
    });
  });
});

describe("Compras locais", () => {
  test("compra local sem nota fiscal é recusada", async () => {
    const usuario = (await db.query("select gen_random_uuid() as id")).rows[0].id;
    const savassi = await loja(db, "savassi");
    const tenant = savassi.tenant_id;
    await db.query("insert into auth.users (id) values ($1)", [usuario]);
    await db.query("insert into membros (user_id, tenant_id, papel, nome, loja_id) values ($1, $2, 'gerente', 'Teste', $3)", [usuario, tenant, savassi.id]);
    await como(db, { usuario }, async () => {
      await assert.rejects(
        db.query("select registrar_compra($1, $2::jsonb, $3::jsonb)", [savassi.id, JSON.stringify({ fornecedor: "Atacado X" }), "[]"]),
        /nota fiscal/,
      );
    });
  });
});
