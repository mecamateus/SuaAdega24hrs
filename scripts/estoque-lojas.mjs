// Saldo de demonstração de cada produto em cada loja (determinístico).
// Usado pelo gerador do seed e espelhado em src/lib/demo/estoque.ts
export function saldoDemo(lojaSlug, tipo, produtoSlug, base) {
  if (tipo === "matriz") return base * 6;
  let h = 2166136261;
  for (const ch of lojaSlug + ":" + produtoSlug) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  const r = (h % 1000) / 1000; // 0..1
  if (r < 0.015) return 0; // poucos esgotados
  if (r < 0.12) return Math.max(1, Math.round(base * 0.08)); // alguns abaixo do mínimo, para mostrar a reposição
  return Math.max(1, Math.round(base * (0.45 + r)));
}
