import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useLoja } from "@/contexto/loja";
import { reais } from "@/lib/formatar";
import { cor, espaco, fonte, raio } from "@/tema";

/** Folha (sheet) nativa no iOS / tela Material no Android para trocar a filial. */
export default function EscolherFilial() {
  const { filiais, filial, escolherFilial } = useLoja();
  return (
    <ScrollView contentContainerStyle={{ padding: espaco.l, gap: espaco.s }} style={{ backgroundColor: cor.fundo }}>
      <Text style={fonte.pequeno}>Cada filial tem o próprio estoque, ofertas e taxa de entrega. O carrinho é separado por filial.</Text>
      {filiais.map((f) => {
        const ativa = f.id === filial?.id;
        return (
          <Pressable
            key={f.id}
            accessibilityRole="radio"
            accessibilityState={{ checked: ativa }}
            onPress={() => {
              escolherFilial(f.slug);
              router.back();
            }}
            android_ripple={{ color: "rgba(255,255,255,0.08)" }}
            style={[st.linha, ativa && { borderColor: cor.marca }]}
          >
            <Ionicons name={ativa ? "radio-button-on" : "radio-button-off"} size={22} color={ativa ? cor.marca : cor.apagado} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: cor.texto, fontWeight: "600", fontSize: 16 }}>{f.nome}</Text>
              <Text style={fonte.pequeno}>
                Entrega {reais(f.taxa_entrega)} · mínimo {reais(f.pedido_minimo)}
              </Text>
            </View>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const st = StyleSheet.create({
  linha: { flexDirection: "row", alignItems: "center", gap: espaco.m, padding: espaco.l, borderRadius: raio.m, backgroundColor: cor.superficie, borderWidth: 1, borderColor: cor.borda, overflow: "hidden" },
});
