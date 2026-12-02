import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { adicionarItem, alterarQuantidade, subtotal, totalItens } from "@/lib/carrinho";
import { precoFinal } from "@/lib/formatar";
import type { ItemCarrinho, Produto } from "@/lib/tipos";
import { useLoja } from "./loja";

interface EstadoCarrinho {
  itens: ItemCarrinho[];
  quantidade: number;
  subtotal: number;
  adicionar: (p: Produto, quantidade: number, gelada: boolean) => void;
  alterar: (produtoId: string, gelada: boolean, quantidade: number) => void;
  limpar: () => void;
}

const Ctx = createContext<EstadoCarrinho | null>(null);

/** Um carrinho por filial (estoque e preço são de cada filial), salvo no aparelho. */
export function ProvedorCarrinho({ children }: { children: React.ReactNode }) {
  const { filial } = useLoja();
  const chave = filial ? `sa24:carrinho:${filial.slug}` : null;
  const [itens, setItens] = useState<ItemCarrinho[]>([]);

  useEffect(() => {
    if (!chave) return;
    AsyncStorage.getItem(chave)
      .then((v) => setItens(v ? (JSON.parse(v) as ItemCarrinho[]) : []))
      .catch(() => setItens([]));
  }, [chave]);

  const salvar = useCallback(
    (novo: ItemCarrinho[]) => {
      setItens(novo);
      if (chave) AsyncStorage.setItem(chave, JSON.stringify(novo)).catch(() => {});
    },
    [chave],
  );

  const valor = useMemo<EstadoCarrinho>(
    () => ({
      itens,
      quantidade: totalItens(itens),
      subtotal: subtotal(itens),
      adicionar: (p, quantidade, gelada) =>
        salvar(adicionarItem(itens, { produto_id: p.id, nome: p.nome, preco: precoFinal(p), imagem_url: p.imagem_url, quantidade, gelada })),
      alterar: (id, gelada, q) => salvar(alterarQuantidade(itens, id, gelada, q)),
      limpar: () => salvar([]),
    }),
    [itens, salvar],
  );
  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}

export function useCarrinho() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useCarrinho fora do ProvedorCarrinho");
  return c;
}
