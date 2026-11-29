// Roda os casos de contrato contra a API real. Precisa de SUPABASE_URL e SUPABASE_PUBLISHABLE_KEY.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, test } from "node:test";
import { casos, cliente, documentada } from "./casos.mjs";

const URL = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
const CHAVE = process.env.SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const spec = JSON.parse(readFileSync(join(import.meta.dirname, "../../docs/api/openapi.json"), "utf8"));

describe("API REST (OpenAPI)", { skip: !URL || !CHAVE ? "defina SUPABASE_URL e SUPABASE_PUBLISHABLE_KEY" : false }, () => {
  for (const c of casos(cliente(URL, CHAVE))) {
    test(c.nome, async () => {
      assert.ok(documentada(spec, c.rota), `${c.rota} não está em docs/api/openapi.json`);
      await c.executar((cond, msg) => assert.ok(cond, msg));
    });
  }
});
