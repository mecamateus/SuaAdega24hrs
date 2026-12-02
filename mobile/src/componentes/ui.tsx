import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, TextInput, View, type PressableProps, type TextInputProps, type ViewStyle } from "react-native";
import * as Haptics from "expo-haptics";
import { cor, espaco, fonte, raio } from "@/tema";

type BotaoProps = Omit<PressableProps, "style"> & {
  titulo: string;
  variante?: "primario" | "secundario" | "perigo" | "texto";
  carregando?: boolean;
  estilo?: ViewStyle;
  icone?: React.ReactNode;
};

/** Botão com retorno tátil e efeito de toque nativo (ripple no Android, opacidade no iOS). */
export function Botao({ titulo, variante = "primario", carregando, estilo, icone, onPress, disabled, ...resto }: BotaoProps) {
  const fundo = variante === "primario" ? cor.marca : variante === "perigo" ? "rgba(248,113,113,0.14)" : variante === "secundario" ? cor.superficie2 : "transparent";
  const texto = variante === "primario" ? cor.sobreMarca : variante === "perigo" ? cor.vermelho : variante === "texto" ? cor.marca : cor.texto;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled || carregando, busy: carregando }}
      android_ripple={{ color: "rgba(255,255,255,0.15)" }}
      disabled={disabled || carregando}
      onPress={(e) => {
        Haptics.selectionAsync().catch(() => {});
        onPress?.(e);
      }}
      style={({ pressed }) => [
        s.botao,
        { backgroundColor: fundo, opacity: disabled ? 0.45 : Platform.OS === "ios" && pressed ? 0.75 : 1 },
        variante === "texto" && { paddingHorizontal: 0, minHeight: 36 },
        estilo,
      ]}
      {...resto}
    >
      {carregando ? (
        <ActivityIndicator color={texto} />
      ) : (
        <View style={s.linha}>
          {icone}
          <Text style={[s.botaoTexto, { color: texto }]}>{titulo}</Text>
        </View>
      )}
    </Pressable>
  );
}

export function Cartao({ children, estilo }: { children: React.ReactNode; estilo?: ViewStyle }) {
  return <View style={[s.cartao, estilo]}>{children}</View>;
}

export function Campo({ rotulo, erro, ...props }: TextInputProps & { rotulo: string; erro?: string | null }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={fonte.pequeno}>{rotulo}</Text>
      <TextInput
        placeholderTextColor={cor.apagado}
        selectionColor={cor.marca}
        accessibilityLabel={rotulo}
        style={[s.campo, erro ? { borderColor: cor.vermelho } : null]}
        {...props}
      />
      {erro ? <Text style={{ color: cor.vermelho, fontSize: 12 }}>{erro}</Text> : null}
    </View>
  );
}

export function Chip({ texto, ativo, onPress }: { texto: string; ativo?: boolean; onPress?: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: ativo }}
      onPress={() => {
        Haptics.selectionAsync().catch(() => {});
        onPress?.();
      }}
      android_ripple={{ color: "rgba(255,255,255,0.12)", borderless: false }}
      style={[s.chip, ativo && { backgroundColor: cor.marca, borderColor: cor.marca }]}
    >
      <Text style={{ color: ativo ? cor.sobreMarca : cor.texto, fontSize: 13, fontWeight: "600" }}>{texto}</Text>
    </Pressable>
  );
}

export function Carregando({ texto }: { texto?: string }) {
  return (
    <View style={s.centro}>
      <ActivityIndicator color={cor.marca} size="large" />
      {texto ? <Text style={[fonte.pequeno, { marginTop: 12 }]}>{texto}</Text> : null}
    </View>
  );
}

export function Vazio({ titulo, texto, acao }: { titulo: string; texto?: string; acao?: React.ReactNode }) {
  return (
    <View style={s.centro}>
      <Text style={fonte.subtitulo}>{titulo}</Text>
      {texto ? <Text style={[fonte.pequeno, { textAlign: "center", marginTop: 6, maxWidth: 280 }]}>{texto}</Text> : null}
      {acao ? <View style={{ marginTop: 16 }}>{acao}</View> : null}
    </View>
  );
}

export function Selo({ texto, tom = "marca" }: { texto: string; tom?: "marca" | "verde" | "vermelho" | "neutro" | "azul" }) {
  const c = { marca: cor.marca, verde: cor.verde, vermelho: cor.vermelho, neutro: cor.suave, azul: cor.azul }[tom];
  return (
    <View style={[s.selo, { backgroundColor: `${c}22` }]}>
      <Text style={{ color: c, fontSize: 12, fontWeight: "700" }}>{texto}</Text>
    </View>
  );
}

export const s = StyleSheet.create({
  botao: { minHeight: 50, borderRadius: raio.m, paddingHorizontal: espaco.l, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  botaoTexto: { fontSize: 16, fontWeight: "700" },
  linha: { flexDirection: "row", alignItems: "center", gap: 8 },
  cartao: { backgroundColor: cor.superficie, borderRadius: raio.g, borderWidth: StyleSheet.hairlineWidth, borderColor: cor.borda, padding: espaco.l },
  campo: {
    minHeight: 48,
    borderRadius: raio.p,
    backgroundColor: cor.superficie2,
    borderWidth: 1,
    borderColor: cor.borda,
    paddingHorizontal: 14,
    color: cor.texto,
    fontSize: 16,
  },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: cor.borda, backgroundColor: cor.superficie, overflow: "hidden" },
  centro: { flex: 1, alignItems: "center", justifyContent: "center", padding: 32 },
  selo: { alignSelf: "flex-start", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
});
