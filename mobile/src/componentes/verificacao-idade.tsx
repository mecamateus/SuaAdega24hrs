import { useEffect, useState } from "react";
import { Modal, StyleSheet, Text, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Botao } from "./ui";
import { cor, espaco, fonte, raio } from "@/tema";

const CHAVE = "sa24:maior18";

/** Venda de bebida alcoólica: confirmação de maioridade na primeira abertura (mesma regra do site). */
export function VerificacaoIdade() {
  const [visivel, setVisivel] = useState(false);
  const [recusou, setRecusou] = useState(false);
  useEffect(() => {
    AsyncStorage.getItem(CHAVE).then((v) => setVisivel(v !== "sim"));
  }, []);
  return (
    <Modal visible={visivel} transparent animationType="fade" statusBarTranslucent onRequestClose={() => {}}>
      <View style={st.fundo}>
        <View style={st.caixa} accessibilityViewIsModal>
          <Text style={st.icone}>🔞</Text>
          <Text style={[fonte.subtitulo, { textAlign: "center" }]}>{recusou ? "Volte quando tiver 18 anos" : "Você tem 18 anos ou mais?"}</Text>
          <Text style={[fonte.pequeno, { textAlign: "center", marginTop: 6 }]}>
            {recusou ? "A venda de bebidas alcoólicas é proibida para menores de 18 anos." : "Este app vende bebidas alcoólicas. Na entrega, o documento com foto pode ser solicitado."}
          </Text>
          {!recusou && (
            <View style={{ flexDirection: "row", gap: espaco.s, marginTop: espaco.l }}>
              <Botao titulo="Não" variante="secundario" estilo={{ flex: 1 }} onPress={() => setRecusou(true)} />
              <Botao
                titulo="Sim, tenho"
                estilo={{ flex: 1 }}
                onPress={() => {
                  AsyncStorage.setItem(CHAVE, "sim");
                  setVisivel(false);
                }}
              />
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}

const st = StyleSheet.create({
  fundo: { flex: 1, backgroundColor: "rgba(0,0,0,0.75)", alignItems: "center", justifyContent: "center", padding: espaco.xl },
  caixa: { width: "100%", maxWidth: 380, backgroundColor: cor.superficie, borderRadius: raio.g, padding: espaco.xl, borderWidth: 1, borderColor: cor.borda },
  icone: { fontSize: 40, textAlign: "center", marginBottom: 8 },
});
