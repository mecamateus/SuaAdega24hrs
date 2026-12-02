import { useMemo, useState } from "react";
import { FlatList, StyleSheet, TextInput, useWindowDimensions, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Cabecalho } from "@/componentes/cabecalho";
import { ProdutoCard } from "@/componentes/produto-card";
import { Vazio } from "@/componentes/ui";
import { useLoja } from "@/contexto/loja";
import { cor, espaco, raio } from "@/tema";

const normalizar = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export default function Buscar() {
  const { produtos } = useLoja();
  const [termo, setTermo] = useState("");
  const { width } = useWindowDimensions();
  const colunas = width >= 700 ? 3 : 2;
  const largura = (width - espaco.l * 2 - espaco.s * (colunas - 1)) / colunas;

  const resultado = useMemo(() => {
    const t = normalizar(termo.trim());
    if (t.length < 2) return [];
    const palavras = t.split(/\s+/);
    return produtos.filter((p) => {
      const alvo = normalizar(`${p.nome} ${p.marca ?? ""} ${p.embalagem ?? ""}`);
      return palavras.every((w) => alvo.includes(w));
    });
  }, [termo, produtos]);

  return (
    <View style={{ flex: 1, backgroundColor: cor.fundo }}>
      <Cabecalho titulo="Buscar" />
      <View style={st.campo}>
        <Ionicons name="search" size={18} color={cor.suave} />
        <TextInput
          autoFocus
          value={termo}
          onChangeText={setTermo}
          placeholder="Heineken, gelo, vinho tinto…"
          placeholderTextColor={cor.apagado}
          selectionColor={cor.marca}
          returnKeyType="search"
          clearButtonMode="while-editing"
          accessibilityLabel="Buscar produtos"
          style={{ flex: 1, color: cor.texto, fontSize: 16 }}
        />
      </View>
      <FlatList
        data={resultado}
        key={colunas}
        numColumns={colunas}
        keyExtractor={(p) => p.id}
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        columnWrapperStyle={{ gap: espaco.s }}
        contentContainerStyle={{ padding: espaco.l, gap: espaco.s, flexGrow: 1 }}
        renderItem={({ item }) => <ProdutoCard produto={item} largura={largura} />}
        ListEmptyComponent={
          termo.trim().length >= 2 ? <Vazio titulo="Nada encontrado" texto={`Não achamos "${termo}" nesta filial.`} /> : <Vazio titulo="O que vai ser hoje?" texto="Digite pelo menos 2 letras." />
        }
      />
    </View>
  );
}

const st = StyleSheet.create({
  campo: { marginHorizontal: espaco.l, height: 48, borderRadius: raio.m, backgroundColor: cor.superficie, flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 14, borderWidth: 1, borderColor: cor.borda },
});
