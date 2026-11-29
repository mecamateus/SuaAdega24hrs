"use client";
import { Download } from "lucide-react";

/** Gera o CSV no próprio navegador (abre no Excel / Google Sheets, separador ;). */
export function ExportarCsv({ nome, linhas }: { nome: string; linhas: (string | number)[][] }) {
  function baixar() {
    const csv = linhas
      .map((l) => l.map((c) => (typeof c === "number" ? String(c).replace(".", ",") : `"${String(c).replace(/"/g, '""')}"`)).join(";"))
      .join("\r\n");
    const url = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: nome });
    a.click();
    URL.revokeObjectURL(url);
  }
  return (
    <button type="button" onClick={baixar} className="inline-flex items-center gap-1.5 rounded-full border border-white/10 px-3 py-1.5 text-xs text-white/80 hover:border-marca/40 hover:text-marca">
      <Download className="h-3.5 w-3.5" /> CSV
    </button>
  );
}
