const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export const reais = (v: number) => brl.format(v);

export const volume = (ml: number | null) =>
  ml == null ? "" : ml >= 1000 ? `${(ml / 1000).toLocaleString("pt-BR")}L` : `${ml}ml`;
