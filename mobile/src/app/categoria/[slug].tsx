import { useMemo } from "react";
import { FlatList, useWindowDimensions } from "react-native";
import { Stack, useLocalSearchParams } from "expo-router";
import { ProdutoCard } from "@/componentes/produto-card";
import { Vazio } from "@/componentes/ui";
import { useLoja } from "@/contexto/loja";
import { cor, espaco } from "@/tema";

export default function Categoria() {
  const { slug, nome } = useLocalSearchParams<{ slug: string; nome?: string }>();
  const { categorias, produtos } = useLoja();
  const { width } = useWindowDimensions();
  const colunas = width >= 700 ? 3 : 2;
  const largura = (width - espaco.l * 2 - espaco.s * (colunas - 1)) / colunas;
  const c = categorias.find((x) => x.slug === slug);
  const lista = useMemo(
    () => produtos.filter((p) => p.categoria_id === c?.id).sort((a, b) => Number(b.estoque > 0) - Number(a.estoque > 0)),
    [produtos, c],
  );
  return (
    <>
      <Stack.Screen options={{ title: c?.nome ?? nome ?? "Categoria" }} />
      <FlatList
        style={{ backgroundColor: cor.fundo }}
        data={lista}
        key={colunas}
        numColumns={colunas}
        keyExtractor={(p) => p.id}
        columnWrapperStyle={{ gap: espaco.s }}
        contentContainerStyle={{ padding: espaco.l, gap: espaco.s, flexGrow: 1 }}
        contentInsetAdjustmentBehavior="automatic"
        renderItem={({ item }) => <ProdutoCard produto={item} largura={largura} />}
        ListEmptyComponent={<Vazio titulo="Nada por aqui" texto="Esta categoria não tem produtos nesta filial." />}
      />
    </>
  );
}
