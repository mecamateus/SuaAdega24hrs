import { Pressable, StyleSheet, Text, View } from "react-native";
import { Image } from "expo-image";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";
import { Ionicons } from "@expo/vector-icons";
import { useCarrinho } from "@/contexto/carrinho";
import { urlImagem } from "@/lib/config";
import { precoFinal, reais } from "@/lib/formatar";
import type { Produto } from "@/lib/tipos";
import { cor, raio } from "@/tema";

export function ProdutoCard({ produto, largura }: { produto: Produto; largura: number }) {
  const { adicionar } = useCarrinho();
  const esgotado = produto.estoque <= 0;
  const img = urlImagem(produto.imagem_url);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${produto.nome}, ${reais(precoFinal(produto))}`}
      onPress={() => router.push({ pathname: "/produto/[id]", params: { id: produto.id } })}
      android_ripple={{ color: "rgba(255,255,255,0.08)" }}
      style={[st.card, { width: largura }]}
    >
      <View style={st.imagem}>
        {img ? <Image source={img} alt="" style={{ width: "100%", height: "100%" }} contentFit="contain" transition={150} /> : <Ionicons name="wine" size={40} color={cor.apagado} />}
        {produto.promocao ? (
          <View style={st.oferta}>
            <Text style={st.ofertaTexto}>-{Math.round((1 - produto.promocao.preco / produto.preco) * 100)}%</Text>
          </View>
        ) : null}
      </View>
      <Text numberOfLines={2} style={st.nome}>
        {produto.nome}
      </Text>
      <View style={st.rodape}>
        <View>
          {produto.preco_promocional != null ? <Text style={st.riscado}>{reais(produto.preco)}</Text> : null}
          <Text style={st.preco}>{reais(precoFinal(produto))}</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Adicionar ${produto.nome}`}
          disabled={esgotado}
          hitSlop={8}
          onPress={() => {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
            adicionar(produto, 1, false);
          }}
          style={[st.mais, esgotado && { backgroundColor: cor.superficie2 }]}
        >
          <Ionicons name={esgotado ? "close" : "add"} size={20} color={esgotado ? cor.apagado : cor.sobreMarca} />
        </Pressable>
      </View>
      {esgotado ? <Text style={st.esgotado}>Esgotado nesta filial</Text> : null}
    </Pressable>
  );
}

const st = StyleSheet.create({
  card: { backgroundColor: cor.superficie, borderRadius: raio.g, padding: 10, borderWidth: StyleSheet.hairlineWidth, borderColor: cor.borda, overflow: "hidden" },
  imagem: { height: 130, borderRadius: raio.m, backgroundColor: "#1d1a17", alignItems: "center", justifyContent: "center", padding: 8 },
  oferta: { position: "absolute", top: 8, left: 8, backgroundColor: cor.marca, borderRadius: 999, paddingHorizontal: 7, paddingVertical: 2 },
  ofertaTexto: { color: cor.sobreMarca, fontWeight: "800", fontSize: 11 },
  nome: { color: cor.texto, fontSize: 14, marginTop: 10, minHeight: 38 },
  rodape: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", marginTop: 6 },
  riscado: { color: cor.apagado, fontSize: 12, textDecorationLine: "line-through" },
  preco: { color: cor.texto, fontSize: 17, fontWeight: "700" },
  mais: { width: 36, height: 36, borderRadius: 18, backgroundColor: cor.marca, alignItems: "center", justifyContent: "center" },
  esgotado: { color: cor.vermelho, fontSize: 11, marginTop: 4 },
});
