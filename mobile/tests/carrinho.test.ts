/// <reference types="node" />
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { adicionarItem, alterarQuantidade, resumoPedido, subtotal, totalItens } from "../src/lib/carrinho";
import type { ItemCarrinho } from "../src/lib/tipos";

const heineken: ItemCarrinho = { produto_id: "h", nome: "Heineken", preco: 7.49, imagem_url: null, quantidade: 2, gelada: false };

describe("Carrinho", () => {
  test("somar o mesmo produto acumula a quantidade", () => {
    const itens = adicionarItem(adicionarItem([], heineken), { ...heineken, quantidade: 3 });
    assert.equal(itens.length, 1);
    assert.equal(itens[0].quantidade, 5);
  });

  test("gelada e natural são itens separados", () => {
    const itens = adicionarItem(adicionarItem([], heineken), { ...heineken, gelada: true, quantidade: 1 });
    assert.equal(itens.length, 2);
    assert.equal(totalItens(itens), 3);
  });

  test("quantidade zero remove o item", () => {
    const itens = alterarQuantidade([heineken], "h", false, 0);
    assert.deepEqual(itens, []);
  });

  test("quantidade tem teto de 999", () => {
    assert.equal(alterarQuantidade([heineken], "h", false, 5000)[0].quantidade, 999);
  });

  test("subtotal arredonda em centavos (sem erro de ponto flutuante)", () => {
    assert.equal(subtotal([{ ...heineken, preco: 0.1, quantidade: 3 }]), 0.3);
    assert.equal(subtotal([heineken]), 14.98);
  });

  test("resumo soma a taxa só na entrega e calcula quanto falta para o mínimo", () => {
    assert.deepEqual(resumoPedido([heineken], 6.9, false, 30), { subtotal: 14.98, taxa: 0, total: 14.98, faltaParaMinimo: 15.02 });
    assert.deepEqual(resumoPedido([heineken], 6.9, true, 10), { subtotal: 14.98, taxa: 6.9, total: 21.88, faltaParaMinimo: 0 });
  });
});
