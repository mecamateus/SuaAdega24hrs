import { useEffect } from "react";
import { Platform } from "react-native";
import { DarkTheme, Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import * as SystemUI from "expo-system-ui";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { ProvedorCarrinho } from "@/contexto/carrinho";
import { ProvedorLoja } from "@/contexto/loja";
import { ProvedorSessao } from "@/contexto/sessao";
import { VerificacaoIdade } from "@/componentes/verificacao-idade";
import { TelaDeErro } from "@/componentes/tela-de-erro";
import { cor } from "@/tema";

SplashScreen.preventAutoHideAsync().catch(() => {});

const tema = {
  ...DarkTheme,
  colors: { ...DarkTheme.colors, background: cor.fundo, card: cor.fundo, primary: cor.marca, text: cor.texto, border: cor.borda },
};

export default function Raiz() {
  useEffect(() => {
    SystemUI.setBackgroundColorAsync(cor.fundo).catch(() => {});
    const t = setTimeout(() => SplashScreen.hideAsync().catch(() => {}), 300);
    return () => clearTimeout(t);
  }, []);

  return (
    <SafeAreaProvider>
      <ThemeProvider value={tema}>
        <ProvedorSessao>
          <ProvedorLoja>
            <ProvedorCarrinho>
              <StatusBar style="light" />
              <Stack
                screenOptions={{
                  headerStyle: { backgroundColor: cor.fundo },
                  headerTintColor: cor.texto,
                  headerTitleStyle: { fontWeight: "700" },
                  headerShadowVisible: false,
                  contentStyle: { backgroundColor: cor.fundo },
                  // iOS: título grande e voltar com gesto de borda; Android: animação Material padrão
                  headerLargeTitle: false,
                  headerBackButtonDisplayMode: "minimal",
                  animation: Platform.OS === "android" ? "fade_from_bottom" : "default",
                }}
              >
                <Stack.Screen name="(abas)" options={{ headerShown: false, title: "Loja" }} />
                <Stack.Screen name="categoria/[slug]" options={{ title: "" }} />
                <Stack.Screen name="produto/[id]" options={{ title: "", presentation: Platform.OS === "ios" ? "modal" : "card" }} />
                <Stack.Screen
                  name="filial"
                  options={{
                    title: "Escolher filial",
                    presentation: "formSheet",
                    sheetAllowedDetents: [0.5, 0.9],
                    sheetGrabberVisible: true,
                    headerShown: Platform.OS === "android",
                  }}
                />
                <Stack.Screen name="checkout" options={{ title: "Finalizar pedido" }} />
                <Stack.Screen name="pedido/[id]" options={{ title: "Pedido", headerBackTitle: "Voltar" }} />
                <Stack.Screen name="equipe/pedidos" options={{ title: "Pedidos da filial" }} />
                <Stack.Screen name="equipe/estoque" options={{ title: "Estoque" }} />
                <Stack.Screen name="equipe/scanner" options={{ title: "Ler código de barras", presentation: "fullScreenModal", headerShown: false }} />
                <Stack.Screen name="equipe/produtos" options={{ title: "Catálogo" }} />
                <Stack.Screen name="equipe/produto" options={{ title: "Produto", presentation: Platform.OS === "ios" ? "modal" : "card" }} />
              </Stack>
              <VerificacaoIdade />
            </ProvedorCarrinho>
          </ProvedorLoja>
        </ProvedorSessao>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

/** Se uma tela falhar, mostra uma mensagem com "tentar de novo" em vez de fechar o app. */
export function ErrorBoundary({ error, retry }: { error: Error; retry: () => Promise<void> }) {
  return <TelaDeErro mensagem={error.message} tentarDeNovo={retry} />;
}
