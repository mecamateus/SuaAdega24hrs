import { useRef, useState } from "react";
import { Linking, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as Haptics from "expo-haptics";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Botao, Carregando } from "@/componentes/ui";
import { cor, espaco, fonte } from "@/tema";

/** Leitor de código de barras (EAN-13/EAN-8/Code 128) com a câmera: abre o produto no estoque. */
export default function Scanner() {
  const [permissao, pedirPermissao] = useCameraPermissions();
  const [lanterna, setLanterna] = useState(false);
  const lido = useRef(false);
  const insets = useSafeAreaInsets();

  if (!permissao) return <Carregando />;
  if (!permissao.granted)
    return (
      <View style={[st.centro, { paddingTop: insets.top }]}>
        <Text style={[fonte.subtitulo, { textAlign: "center" }]}>Precisamos da câmera para ler o código de barras</Text>
        <Text style={[fonte.pequeno, { textAlign: "center" }]}>A imagem não é gravada nem enviada: só o número do código é usado.</Text>
        {permissao.canAskAgain ? <Botao titulo="Permitir câmera" onPress={pedirPermissao} /> : <Botao titulo="Abrir ajustes" onPress={() => Linking.openSettings()} />}
        <Botao titulo="Voltar" variante="texto" onPress={() => router.back()} />
      </View>
    );

  return (
    <View style={{ flex: 1, backgroundColor: "#000" }}>
      <CameraView
        style={StyleSheet.absoluteFill}
        facing="back"
        enableTorch={lanterna}
        barcodeScannerSettings={{ barcodeTypes: ["ean13", "ean8", "upc_a", "code128"] }}
        onBarcodeScanned={({ data }) => {
          if (lido.current) return;
          lido.current = true;
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
          router.dismissTo({ pathname: "/equipe/estoque", params: { codigo: data } });
        }}
      />
      <View style={[st.moldura]} pointerEvents="none">
        <View style={st.janela} />
        <Text style={st.dica}>Aponte para o código de barras do produto</Text>
      </View>
      <View style={[st.barra, { paddingBottom: insets.bottom + espaco.l }]}>
        <Botao titulo={lanterna ? "Desligar lanterna" : "Lanterna"} variante="secundario" estilo={{ flex: 1 }} onPress={() => setLanterna((v) => !v)} />
        <Botao titulo="Fechar" estilo={{ flex: 1 }} onPress={() => router.back()} />
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  centro: { flex: 1, backgroundColor: cor.fundo, alignItems: "center", justifyContent: "center", padding: espaco.xl, gap: espaco.m },
  moldura: { ...StyleSheet.absoluteFill, alignItems: "center", justifyContent: "center" },
  janela: { width: "78%", height: 170, borderRadius: 18, borderWidth: 3, borderColor: cor.marca },
  dica: { color: "#fff", marginTop: 18, fontSize: 15, fontWeight: "600", textShadowColor: "#000", textShadowRadius: 6 },
  barra: { position: "absolute", bottom: 0, left: 0, right: 0, flexDirection: "row", gap: espaco.s, padding: espaco.l },
});
