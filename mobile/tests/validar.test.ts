/// <reference types="node" />
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { validarCheckout } from "../src/lib/validar";
import { mascaraTelefone, proximoStatus, telefoneValido, volume } from "../src/lib/formatar";

const ok = { nome: "Mateus", telefone: "(31) 99999-8888", entrega: false, logradouro: "", numero: "", bairro: "" };

describe("Checkout", () => {
  test("retirada só exige nome e WhatsApp", () => {
    assert.deepEqual(validarCheckout(ok), {});
  });
  test("WhatsApp sem DDD é recusado", () => {
    assert.ok(validarCheckout({ ...ok, telefone: "99999-8888" }).telefone);
  });
  test("entrega exige rua, número e bairro", () => {
    const e = validarCheckout({ ...ok, entrega: true });
    assert.deepEqual(Object.keys(e).sort(), ["bairro", "logradouro", "numero"]);
  });
});

describe("Formatação", () => {
  test("máscara do telefone enquanto digita", () => {
    assert.equal(mascaraTelefone("31"), "(31");
    assert.equal(mascaraTelefone("3133334444"), "(31) 3333-4444");
    assert.equal(mascaraTelefone("31999998888"), "(31) 99999-8888");
    assert.equal(mascaraTelefone("3199999888877"), "(31) 99999-8888");
    assert.ok(telefoneValido("(31) 3333-4444"));
  });
  test("volume em ml ou litros", () => {
    assert.equal(volume(350), "350 ml");
    assert.equal(volume(1000), "1 L");
    assert.equal(volume(null), null);
  });
});

describe("Fluxo do pedido no painel", () => {
  test("retirada: pronto → entregue; entrega: pronto → saiu para entrega", () => {
    assert.equal(proximoStatus("pendente", "retirada"), "confirmado");
    assert.equal(proximoStatus("pronto", "retirada"), "entregue");
    assert.equal(proximoStatus("pronto", "entrega"), "em_rota");
    assert.equal(proximoStatus("em_rota", "entrega"), "entregue");
    assert.equal(proximoStatus("entregue", "entrega"), null);
  });
});
