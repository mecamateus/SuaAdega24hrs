import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useLoja } from "@/contexto/loja";
import { cor, espaco, fonte } from "@/tema";

/** Cabeçalho das abas: respeita a área segura (notch / câmera) e mostra a filial escolhida. */
export function Cabecalho({ titulo, mostrarFilial = true, direita }: { titulo: string; mostrarFilial?: boolean; direita?: React.ReactNode }) {
  const topo = useSafeAreaInsets().top;
  const { filial } = useLoja();
  return (
    <View style={[st.caixa, { paddingTop: topo + espaco.s }]}>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Text style={fonte.titulo} accessibilityRole="header">
          {titulo}
        </Text>
        {direita}
      </View>
      {mostrarFilial && filial ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Comprando em ${filial.nome}. Trocar de filial`}
          onPress={() => router.push("/filial")}
          style={st.filial}
          hitSlop={6}
        >
          <Ionicons name="location" size={14} color={cor.marca} />
          <Text style={{ color: cor.suave, fontSize: 13 }}>
            Comprando em <Text style={{ color: cor.texto, fontWeight: "600" }}>{filial.nome}</Text>
          </Text>
          <Ionicons name="chevron-down" size={14} color={cor.suave} />
        </Pressable>
      ) : null}
    </View>
  );
}

const st = StyleSheet.create({
  caixa: { paddingHorizontal: espaco.l, paddingBottom: espaco.m, backgroundColor: cor.fundo },
  filial: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 6, alignSelf: "flex-start" },
});
