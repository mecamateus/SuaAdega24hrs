import { useCallback, useMemo, useState } from "react";
import { Alert, FlatList, Pressable, RefreshControl, StyleSheet, Text, TextInput, View } from "react-native";
import { router, Stack, useFocusEffect } from "expo-router";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { Chip, Selo, Vazio } from "@/componentes/ui";
import { urlImagem } from "@/lib/config";
import { listarProdutosCadastro } from "@/lib/dados";
import { reais } from "@/lib/formatar";
import { cor, espaco, raio } from "@/tema";

type Item = Awaited<ReturnType<typeof listarProdutosCadastro>>[number];

/** Catálogo da rede (só a matriz): lista, busca e atalho para cadastrar ou editar (CRUD). */
export default function Produtos() {
  const [lista, setLista] = useState<Item[]>([]);
  const [busca, setBusca] = useState("");
  const [inativos, setInativos] = useState(false);
  const [carregando, setCarregando] = useState(false);

  const carregar = useCallback(async () => {
    setCarregando(true);
    try {
      setLista(await listarProdutosCadastro());
    } catch (e) {
      Alert.alert("Erro", (e as Error).message);
    } finally {
      setCarregando(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      carregar();
    }, [carregar]),
  );

  const visiveis = useMemo(() => {
    const t = busca.trim().toLowerCase();
    return lista.filter((p) => p.ativo !== inativos && (!t || p.nome.toLowerCase().includes(t) || p.ean?.includes(t) || p.sku?.toLowerCase().includes(t)));
  }, [lista, busca, inativos]);

  return (
    <View style={{ flex: 1, backgroundColor: cor.fundo }}>
      <Stack.Screen
        options={{
          headerRight: () => (
            <Pressable accessibilityRole="button" accessibilityLabel="Novo produto" hitSlop={10} onPress={() => router.push("/equipe/produto")}>
              <Ionicons name="add-circle" size={28} color={cor.marca} />
            </Pressable>
          ),
        }}
      />
      <View style={st.busca}>
        <Ionicons name="search" size={16} color={cor.suave} />
        <TextInput value={busca} onChangeText={setBusca} placeholder="Nome, EAN ou SKU" placeholderTextColor={cor.apagado} style={{ flex: 1, color: cor.texto }} accessibilityLabel="Buscar produto" />
      </View>
      <View style={{ flexDirection: "row", gap: espaco.s, paddingHorizontal: espaco.l, paddingTop: espaco.s }}>
        <Chip texto={`Ativos (${lista.filter((p) => p.ativo).length})`} ativo={!inativos} onPress={() => setInativos(false)} />
        <Chip texto={`Fora de linha (${lista.filter((p) => !p.ativo).length})`} ativo={inativos} onPress={() => setInativos(true)} />
      </View>
      <FlatList
        data={visiveis}
        keyExtractor={(p) => p.id}
        initialNumToRender={20}
        contentContainerStyle={{ padding: espaco.l, gap: espaco.s, flexGrow: 1 }}
        refreshControl={<RefreshControl refreshing={carregando} onRefresh={carregar} tintColor={cor.marca} colors={[cor.marca]} />}
        ListEmptyComponent={!carregando ? <Vazio titulo="Nenhum produto" /> : undefined}
        renderItem={({ item: p }) => {
          const img = urlImagem(p.imagem_url);
          return (
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push({ pathname: "/equipe/produto", params: { id: p.id } })}
              android_ripple={{ color: "rgba(255,255,255,0.08)" }}
              style={st.linha}
            >
              <View style={st.foto}>{img ? <Image source={img} alt="" style={{ width: "100%", height: "100%" }} contentFit="contain" /> : null}</View>
              <View style={{ flex: 1 }}>
                <Text numberOfLines={1} style={{ color: cor.texto }}>
                  {p.nome}
                </Text>
                <Text style={{ color: cor.apagado, fontSize: 12 }}>{p.sku ?? p.ean ?? "sem código"}</Text>
              </View>
              {!p.ativo ? <Selo texto="Inativo" tom="neutro" /> : <Text style={{ color: cor.texto, fontWeight: "700" }}>{reais(p.preco)}</Text>}
            </Pressable>
          );
        }}
      />
    </View>
  );
}

const st = StyleSheet.create({
  busca: { marginHorizontal: espaco.l, marginTop: espaco.s, height: 44, borderRadius: raio.m, backgroundColor: cor.superficie, flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, borderWidth: 1, borderColor: cor.borda },
  linha: { flexDirection: "row", alignItems: "center", gap: espaco.m, backgroundColor: cor.superficie, borderRadius: raio.m, padding: espaco.m, overflow: "hidden" },
  foto: { width: 42, height: 42, borderRadius: 8, backgroundColor: "#1d1a17", padding: 3 },
});
