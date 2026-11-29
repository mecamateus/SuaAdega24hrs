// Reporter do node:test que grava um JSON simples (nome, suíte, arquivo, linha, duração, status).
// Usado para alimentar a seção "Testes" da página de apresentação.
import { relative } from "node:path";

export default async function* reporterJson(source) {
  const testes = [];
  const pilha = [];
  for await (const ev of source) {
    if (ev.type === "test:start") pilha[ev.data.nesting] = ev.data.name;
    if ((ev.type === "test:pass" || ev.type === "test:fail") && ev.data.details?.type !== "suite" && ev.data.file) {
      testes.push({
        nome: ev.data.name,
        suite: pilha.slice(0, ev.data.nesting).join(" › "),
        arquivo: relative(process.cwd(), ev.data.file),
        linha: ev.data.line,
        ms: Math.round(ev.data.details.duration_ms),
        ok: ev.type === "test:pass",
        erro: ev.type === "test:fail" ? String(ev.data.details.error?.cause?.message ?? ev.data.details.error?.message ?? "") : undefined,
      });
    }
  }
  yield JSON.stringify({ quando: new Date().toISOString(), testes }, null, 2);
}
