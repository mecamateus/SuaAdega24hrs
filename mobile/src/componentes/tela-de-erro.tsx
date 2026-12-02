import { Text, View } from "react-native";
import { Botao } from "./ui";
import { cor, espaco, fonte } from "@/tema";

export function TelaDeErro({ mensagem, tentarDeNovo }: { mensagem: string; tentarDeNovo: () => void }) {
  return (
    <View style={{ flex: 1, backgroundColor: cor.fundo, alignItems: "center", justifyContent: "center", padding: espaco.xl, gap: espaco.m }}>
      <Text style={{ fontSize: 40 }}>🍺</Text>
      <Text style={[fonte.subtitulo, { textAlign: "center" }]}>Algo deu errado nesta tela</Text>
      <Text style={[fonte.pequeno, { textAlign: "center" }]}>{mensagem}</Text>
      <Botao titulo="Tentar de novo" onPress={tentarDeNovo} />
    </View>
  );
}
