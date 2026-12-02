import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { listarCategorias, listarFiliais, produtosDaLoja } from "@/lib/dados";
import type { Categoria, Loja, Produto } from "@/lib/tipos";

interface EstadoLoja {
  filiais: Loja[];
  filial: Loja | null;
  categorias: Categoria[];
  produtos: Produto[];
  carregando: boolean;
  erro: string | null;
  escolherFilial: (slug: string) => void;
  recarregar: () => Promise<void>;
}

const Ctx = createContext<EstadoLoja | null>(null);
const CHAVE = "sa24:filial";

/** Filial escolhida pelo cliente: cada filial tem estoque, preço promocional e taxa próprios. */
export function ProvedorLoja({ children }: { children: React.ReactNode }) {
  const [filiais, setFiliais] = useState<Loja[]>([]);
  const [slug, setSlug] = useState<string | null>(null);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [catalogo, setCatalogo] = useState<{ lojaId: string; produtos: Produto[] } | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const filial = useMemo(() => filiais.find((f) => f.slug === slug) ?? filiais[0] ?? null, [filiais, slug]);

  const carregarBase = useCallback(async () => {
    const [todas, cats, salvo] = await Promise.all([listarFiliais(), listarCategorias(), AsyncStorage.getItem(CHAVE)]);
    const ativas = todas.filter((l) => l.tipo === "filial" && l.ativo);
    setFiliais(ativas);
    setCategorias(cats);
    setSlug((atual) => atual ?? (ativas.some((f) => f.slug === salvo) ? salvo : (ativas[0]?.slug ?? null)));
  }, []);

  const recarregar = useCallback(async () => {
    setErro(null);
    try {
      await carregarBase();
    } catch (e) {
      setErro((e as Error).message);
    }
  }, [carregarBase]);

  useEffect(() => {
    const t = setTimeout(() => carregarBase().catch((e) => setErro((e as Error).message)), 0);
    return () => clearTimeout(t);
  }, [carregarBase]);

  // catálogo da filial escolhida; "carregando" é derivado: ainda não chegou o catálogo desta filial
  useEffect(() => {
    if (!filial) return;
    let vivo = true;
    produtosDaLoja(filial.id)
      .then((p) => vivo && setCatalogo({ lojaId: filial.id, produtos: p }))
      .catch((e) => vivo && setErro((e as Error).message));
    return () => {
      vivo = false;
    };
  }, [filial]);
  const carregando = !filial || !catalogo || catalogo.lojaId !== filial.id;
  // enquanto troca de filial, mantém a lista anterior na tela até a nova chegar
  const produtos = catalogo?.produtos ?? [];

  const escolherFilial = useCallback((novo: string) => {
    setSlug(novo);
    AsyncStorage.setItem(CHAVE, novo).catch(() => {});
  }, []);

  const recarregarTudo = useCallback(async () => {
    await recarregar();
    if (filial) setCatalogo({ lojaId: filial.id, produtos: await produtosDaLoja(filial.id) });
  }, [recarregar, filial]);

  return (
    <Ctx.Provider value={{ filiais, filial, categorias, produtos, carregando, erro, escolherFilial, recarregar: recarregarTudo }}>{children}</Ctx.Provider>
  );
}

export function useLoja() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useLoja fora do ProvedorLoja");
  return c;
}
