"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ItemCarrinho } from "./tipos";

interface Ctx {
  itens: ItemCarrinho[];
  adicionar: (item: Omit<ItemCarrinho, "quantidade">, qtd?: number) => void;
  alterar: (produto_id: string, gelada: boolean, quantidade: number) => void;
  limpar: () => void;
  totalItens: number;
  subtotal: number;
}

const CarrinhoCtx = createContext<Ctx | null>(null);
const CHAVE = "sa24:carrinho";

export function CarrinhoProvider({ children, chave = CHAVE }: { children: React.ReactNode; chave?: string }) {
  const [itens, setItens] = useState<ItemCarrinho[]>([]);

  useEffect(() => {
    try {
      const salvo = localStorage.getItem(chave);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- hidratação única a partir do localStorage
      if (salvo) setItens(JSON.parse(salvo));
    } catch {}
  }, [chave]);

  useEffect(() => {
    try {
      localStorage.setItem(chave, JSON.stringify(itens));
    } catch {}
  }, [chave, itens]);

  const adicionar = useCallback<Ctx["adicionar"]>((item, qtd = 1) => {
    setItens((atual) => {
      const i = atual.findIndex((x) => x.produto_id === item.produto_id && x.gelada === item.gelada);
      if (i < 0) return [...atual, { ...item, quantidade: qtd }];
      const novo = [...atual];
      novo[i] = { ...novo[i], quantidade: novo[i].quantidade + qtd };
      return novo;
    });
  }, []);

  const alterar = useCallback<Ctx["alterar"]>((produto_id, gelada, quantidade) => {
    setItens((atual) =>
      quantidade <= 0
        ? atual.filter((x) => !(x.produto_id === produto_id && x.gelada === gelada))
        : atual.map((x) => (x.produto_id === produto_id && x.gelada === gelada ? { ...x, quantidade } : x))
    );
  }, []);

  const valor = useMemo<Ctx>(
    () => ({
      itens,
      adicionar,
      alterar,
      limpar: () => setItens([]),
      totalItens: itens.reduce((s, i) => s + i.quantidade, 0),
      subtotal: Math.round(itens.reduce((s, i) => s + i.preco * i.quantidade, 0) * 100) / 100,
    }),
    [itens, adicionar, alterar]
  );

  return <CarrinhoCtx.Provider value={valor}>{children}</CarrinhoCtx.Provider>;
}

export function useCarrinho() {
  const ctx = useContext(CarrinhoCtx);
  if (!ctx) throw new Error("useCarrinho fora do CarrinhoProvider");
  return ctx;
}
