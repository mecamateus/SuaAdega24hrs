import type { ReactNode } from "react";

const PALAVRAS = new Set(
  (
    "select insert update delete into from where and or not set returning if then else elsif end begin declare " +
    "raise exception for create replace function returns table language security definer as values on using with check " +
    "policy exists join is null found coalesce case when limit order by nulls last loop return grant execute to revoke all " +
    "export const let async await import type default function new throw true false"
  ).split(" "),
);

/** Realce de sintaxe simples (SQL e TS), sem dependências: comentário, texto, palavra-chave. */
export function Realce({ codigo }: { codigo: string }) {
  return (
    <>
      {codigo.split("\n").map((linha, n) => (
        <div key={n} className="whitespace-pre">
          {linha ? pintar(linha) : " "}
        </div>
      ))}
    </>
  );
}

function pintar(linha: string): ReactNode[] {
  const saida: ReactNode[] = [];
  const re = /(--.*$|\/\/.*$|\/\*.*?\*\/|\{\/\*.*?\*\/\}|'[^']*'|"[^"]*"|`[^`]*`|\b[A-Za-z_][A-Za-z0-9_]*\b|\d+(?:\.\d+)?)/g;
  let ultimo = 0;
  for (const m of linha.matchAll(re)) {
    const t = m[0];
    const i = m.index ?? 0;
    if (i > ultimo) saida.push(linha.slice(ultimo, i));
    let cls = "";
    if (t.startsWith("--") || t.startsWith("//") || t.startsWith("/*") || t.startsWith("{/*")) cls = "text-white/35 italic";
    else if (/^['"`]/.test(t)) cls = "text-emerald-300";
    else if (/^\d/.test(t)) cls = "text-orange-300";
    else if (PALAVRAS.has(t.toLowerCase())) cls = "text-sky-300";
    else if (/^(for update|pode_na_loja|eh_matriz|criar_pedido|auth|uid)$/.test(t)) cls = "text-marca";
    saida.push(cls ? <span key={i} className={cls}>{t}</span> : t);
    ultimo = i + t.length;
  }
  if (ultimo < linha.length) saida.push(linha.slice(ultimo));
  return saida;
}
