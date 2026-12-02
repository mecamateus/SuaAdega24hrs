import { Platform } from "react-native";

/** Mesma identidade do site: fundo quase preto, âmbar de cerveja como cor de destaque. */
export const cor = {
  fundo: "#0a0908",
  superficie: "#161412",
  superficie2: "#211e1b",
  borda: "rgba(255,255,255,0.09)",
  texto: "#fafaf9",
  suave: "#a8a29e",
  apagado: "#78716c",
  marca: "#fbbf24",
  marcaForte: "#f59e0b",
  sobreMarca: "#1c1917",
  verde: "#4ade80",
  vermelho: "#f87171",
  azul: "#60a5fa",
};

export const raio = { p: 10, m: 16, g: 24 };
export const espaco = { xs: 4, s: 8, m: 12, l: 16, xl: 24 };

/** Sombra/elevação no padrão de cada plataforma: shadow* no iOS, elevation (Material) no Android. */
export const elevacao = Platform.select({
  ios: { shadowColor: "#000", shadowOpacity: 0.35, shadowRadius: 12, shadowOffset: { width: 0, height: 6 } },
  android: { elevation: 6 },
  default: {},
});

export const fonte = {
  titulo: { fontSize: 26, fontWeight: "700" as const, color: cor.texto, letterSpacing: -0.4 },
  subtitulo: { fontSize: 18, fontWeight: "600" as const, color: cor.texto },
  corpo: { fontSize: 15, color: cor.texto },
  pequeno: { fontSize: 13, color: cor.suave },
};
