import { Alert, FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { Image } from "expo-image";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Cabecalho } from "@/componentes/cabecalho";
import { Botao, Vazio } from "@/componentes/ui";
import { useCarrinho } from "@/contexto/carrinho";
import { useLoja } from "@/contexto/loja";
import { urlImagem } from "@/lib/config";
import { reais } from "@/lib/formatar";
import { cor, espaco, raio } from "@/tema";

export default function Carrinho() {
  const { itens, subtotal, alterar, limpar } = useCarrinho();
  const { filial } = useLoja();
  const baixo = useSafeAreaInsets().bottom;
  const falta = filial ? Math.max(0, filial.pedido_minimo - subtotal) : 0;

  return (
    <View style={{ flex: 1, backgroundColor: cor.fundo }}>
      <Cabecalho
        titulo="Carrinho"
        direita={
          itens.length ? (
            <Botao
              titulo="Limpar"
              variante="texto"
              onPress={() =>
                Alert.alert("Limpar carrinho?", "Todos os itens serão removidos.", [
                  { text: "Cancelar", style: "cancel" },
                  { text: "Limpar", style: "destructive", onPress: limpar },
                ])
              }
            />
          ) : null
        }
      />
      <FlatList
        data={itens}
        keyExtractor={(i) => `${i.produto_id}-${i.gelada}`}
        contentContainerStyle={{ padding: espaco.l, gap: espaco.s, flexGrow: 1 }}
        ListEmptyComponent={<Vazio titulo="Carrinho vazio" texto="Escolha suas bebidas na aba Loja." acao={<Botao titulo="Ver a loja" onPress={() => router.navigate("/")} />} />}
        renderItem={({ item }) => {
          const img = urlImagem(item.imagem_url);
          return (
            <View style={st.item}>
              <View style={st.foto}>{img ? <Image source={img} alt="" style={{ width: "100%", height: "100%" }} contentFit="contain" /> : null}</View>
              <View style={{ flex: 1 }}>
                <Text numberOfLines={2} style={{ color: cor.texto, fontSize: 14 }}>
                  {item.nome}
                </Text>
                {item.gelada ? <Text style={{ color: cor.azul, fontSize: 12 }}>❄ Gelada</Text> : null}
                <Text style={{ color: cor.texto, fontWeight: "700", marginTop: 4 }}>{reais(item.preco * item.quantidade)}</Text>
              </View>
              <View style={st.qtd}>
                <Pressable accessibilityLabel="Diminuir" hitSlop={8} onPress={() => alterar(item.produto_id, item.gelada, item.quantidade - 1)} style={st.qtdBotao}>
                  <Ionicons name={item.quantidade === 1 ? "trash-outline" : "remove"} size={16} color={cor.texto} />
                </Pressable>
                <Text style={{ color: cor.texto, minWidth: 22, textAlign: "center", fontWeight: "700" }}>{item.quantidade}</Text>
                <Pressable accessibilityLabel="Aumentar" hitSlop={8} onPress={() => alterar(item.produto_id, item.gelada, item.quantidade + 1)} style={st.qtdBotao}>
                  <Ionicons name="add" size={16} color={cor.texto} />
                </Pressable>
              </View>
            </View>
          );
        }}
      />
      {itens.length > 0 && (
        <View style={[st.rodape, { paddingBottom: baixo + espaco.l }]}>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <Text style={{ color: cor.suave }}>Subtotal</Text>
            <Text style={{ color: cor.texto, fontWeight: "700", fontSize: 18 }}>{reais(subtotal)}</Text>
          </View>
          {falta > 0 ? <Text style={{ color: cor.marca, fontSize: 13, marginTop: 6 }}>Faltam {reais(falta)} para o pedido mínimo da filial.</Text> : null}
          <Botao titulo="Continuar" estilo={{ marginTop: espaco.m }} disabled={falta > 0} onPress={() => router.push("/checkout")} />
        </View>
      )}
    </View>
  );
}

const st = StyleSheet.create({
  item: { flexDirection: "row", alignItems: "center", gap: espaco.m, backgroundColor: cor.superficie, borderRadius: raio.m, padding: espaco.m, borderWidth: StyleSheet.hairlineWidth, borderColor: cor.borda },
  foto: { width: 56, height: 56, borderRadius: raio.p, backgroundColor: "#1d1a17", padding: 4 },
  qtd: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: cor.superficie2, borderRadius: 999, padding: 4 },
  qtdBotao: { width: 30, height: 30, borderRadius: 15, alignItems: "center", justifyContent: "center" },
  rodape: { padding: espaco.l, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: cor.borda, backgroundColor: cor.superficie },
});
