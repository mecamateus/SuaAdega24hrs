import "server-only";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

export type Parte = { arquivo: string; linha: number; codigo: string };

/**
 * Lê um trecho REAL do repositório no build: começa na primeira linha que contém `inicio`
 * e pega `n` linhas. Se o código mudar, a página de apresentação muda junto.
 */
export function trecho(arquivo: string, inicio: string, n: number, deslocar = 0): Parte {
  const linhas = readFileSync(join(/* turbopackIgnore: true */ process.cwd(), arquivo), "utf8").split("\n");
  const i = linhas.findIndex((l) => l.includes(inicio));
  if (i < 0) throw new Error(`Trecho "${inicio}" não encontrado em ${arquivo}`);
  const de = i + deslocar;
  const sel = linhas.slice(de, de + n);
  // tira o recuo comum para o trecho começar na margem
  const recuo = Math.min(...sel.filter((l) => l.trim()).map((l) => l.match(/^ */)![0].length));
  return { arquivo, linha: de + 1, codigo: sel.map((l) => l.slice(recuo)).join("\n") };
}

export function listar(pasta: string, prefixo = ""): Parte {
  const nomes = readdirSync(join(/* turbopackIgnore: true */ process.cwd(), pasta)).sort();
  return { arquivo: pasta, linha: 0, codigo: nomes.map((n) => `${prefixo}${n}`).join("\n") };
}

/** Bloco inteiro a partir da linha que contém `inicio` (ou `voltar` linhas antes) até fechar na mesma indentação. */
export function bloco(arquivo: string, inicio: string, voltar = 0): Parte {
  const linhas = readFileSync(join(/* turbopackIgnore: true */ process.cwd(), arquivo), "utf8").split("\n");
  const achou = linhas.findIndex((l) => l.includes(inicio));
  if (achou < 0) throw new Error(`Trecho "${inicio}" não encontrado em ${arquivo}`);
  const de = achou - voltar;
  const recuo = linhas[de].match(/^ */)![0].length;
  let ate = de + 1;
  while (ate < linhas.length && !(linhas[ate].match(/^ */)![0].length === recuo && /^\s*[})\]]/.test(linhas[ate]))) ate++;
  const sel = linhas.slice(de, ate + 1);
  return { arquivo, linha: de + 1, codigo: sel.map((l) => l.slice(recuo)).join("\n") };
}
