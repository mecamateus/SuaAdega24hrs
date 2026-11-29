import "server-only";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

export type Resultado = { nome: string; suite: string; arquivo: string; linha?: number; ms: number; ok: boolean };
export type Grupo = { id: string; titulo: string; ferramenta: string; quando?: string; testes: Resultado[] };

const ler = (f: string) => {
  const p = join(/* turbopackIgnore: true */ process.cwd(), "tests/.resultados", f);
  return existsSync(p) ? JSON.parse(readFileSync(p, "utf8")) : null;
};

/** Resultados da última execução (gravados por `npm test` e commitados junto com o código). */
export function resultadosDosTestes(): Grupo[] {
  const db = ler("db.json");
  const api = ler("api.json");
  const e2e = ler("e2e.json");

  const fronts: Resultado[] = [];
  const andar = (s: { title: string; suites?: unknown[]; specs?: { title: string; file: string; line: number; ok: boolean; tests: { results: { duration: number }[] }[] }[] }, pai: string) => {
    const suite = [pai, s.title].filter((t) => t && !t.endsWith(".ts")).join(" › ");
    for (const sp of s.specs ?? [])
      fronts.push({ nome: sp.title, suite, arquivo: `tests/e2e/${sp.file}`, linha: sp.line, ok: sp.ok, ms: Math.round(sp.tests[0]?.results.at(-1)?.duration ?? 0) });
    for (const f of (s.suites ?? []) as Parameters<typeof andar>[0][]) andar(f, suite);
  };
  for (const s of e2e?.suites ?? []) andar(s, "");

  return [
    { id: "banco", titulo: "Banco de dados", ferramenta: "node:test + PostgreSQL 16", quando: db?.quando, testes: db?.testes ?? [] },
    { id: "api", titulo: "API REST", ferramenta: "OpenAPI 3 · PostgREST (Supabase)", quando: api?.quando, testes: api?.testes ?? [] },
    { id: "front", titulo: "Front-end", ferramenta: "Playwright · Chromium", quando: e2e?.stats?.startTime, testes: fronts },
  ];
}
