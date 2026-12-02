import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { Image } from "expo-image";
import { router, Stack, useLocalSearchParams } from "expo-router";
import * as Haptics from "expo-haptics";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Botao, Chip, Selo, Vazio } from "@/componentes/ui";
import { useCarrinho } from "@/contexto/carrinho";
import { useLoja } from "@/contexto/loja";
import { urlImagem } from "@/lib/config";
import { fichaDoProduto } from "@/lib/dados";
import { precoFinal, reais, volume } from "@/lib/formatar";
import { cor, espaco, fonte, raio } from "@/tema";

const legivel = (v: unknown) => (Array.isArray(v) ? v.join(", ") : typeof v === "boolean" ? (v ? "Sim" : null) : v == null ? null : String(v));
const rotulo = (k: string) => k.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());

export default function ProdutoDetalhe() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { produtos, filial } = useLoja();
  const { adicionar } = useCarrinho();
  const baixo = useSafeAreaInsets().bottom;
  const p = produtos.find((x) => x.id === id);
  const [qtd, setQtd] = useState(1);
  const [gelada, setGelada] = useState(false);
  const [ficha, setFicha] = useState<Record<string, unknown>>({});

  useEffect(() => {
    if (id) fichaDoProduto(id).then(setFicha);
  }, [id]);

  if (!p) return <Vazio titulo="Produto indisponível" texto="Ele não está no catálogo desta filial." />;
  const img = urlImagem(p.imagem_url);
  const linhas: [string, string | null][] = [
    ["Marca", p.marca],
    ["Volume", volume(p.volume_ml)],
    ["Teor alcoólico", p.teor_alcoolico == null ? null : p.teor_alcoolico > 0 ? `${p.teor_alcoolico.toLocaleString("pt-BR")}%` : "Sem álcool"],
    ["Embalagem", p.embalagem],
    ...Object.entries(ficha).map(([k, v]) => [rotulo(k), legivel(v)] as [string, string | null]),
  ];
  const esgotado = p.estoque <= 0;

  return (
    <View style={{ flex: 1, backgroundColor: cor.fundo }}>
      <Stack.Screen options={{ title: "" }} />
      <ScrollView contentContainerStyle={{ padding: espaco.l, paddingBottom: 140 }}>
        <View style={st.foto}>{img ? <Image source={img} alt={p.nome} style={{ width: "100%", height: "100%" }} contentFit="contain" transition={200} /> : null}</View>
        {p.marca ? <Text style={st.marca}>{p.marca.toUpperCase()}</Text> : null}
        <Text style={[fonte.titulo, { marginTop: 4 }]}>{p.nome}</Text>
        <View style={{ flexDirection: "row", alignItems: "baseline", gap: 10, marginTop: espaco.m }}>
          <Text style={{ color: cor.texto, fontSize: 30, fontWeight: "800" }}>{reais(precoFinal(p))}</Text>
          {p.preco_promocional != null ? <Text style={{ color: cor.apagado, textDecorationLine: "line-through" }}>{reais(p.preco)}</Text> : null}
        </View>
        {p.promocao ? <Text style={st.promo}>Oferta nas próximas {p.promocao.restantes} unidades. Depois volta para {reais(p.preco)}.</Text> : null}
        <View style={{ marginTop: 8 }}>
          <Selo texto={esgotado ? "Esgotado nesta filial" : `${p.estoque} em estoque na ${filial?.nome ?? "filial"}`} tom={esgotado ? "vermelho" : "verde"} />
        </View>

        {p.vende_gelada && !esgotado ? (
          <View style={{ flexDirection: "row", gap: espaco.s, marginTop: espaco.l }}>
            <Chip texto="Natural" ativo={!gelada} onPress={() => setGelada(false)} />
            <Chip texto="❄ Gelada" ativo={gelada} onPress={() => setGelada(true)} />
          </View>
        ) : null}

        <Text style={[fonte.subtitulo, { marginTop: espaco.xl }]}>Ficha técnica</Text>
        <View style={st.ficha}>
          {linhas
            .filter(([, v]) => v)
            .map(([k, v]) => (
              <View key={k} style={st.linhaFicha}>
                <Text style={{ color: cor.suave }}>{k}</Text>
                <Text style={{ color: cor.texto, flexShrink: 1, textAlign: "right" }}>{v}</Text>
              </View>
            ))}
        </View>
      </ScrollView>

      {!esgotado && (
        <View style={[st.barra, { paddingBottom: baixo + espaco.m }]}>
          <View style={st.qtd}>
            <Botao titulo="−" variante="texto" accessibilityLabel="Diminuir" onPress={() => setQtd((q) => Math.max(1, q - 1))} estilo={{ minWidth: 40 }} />
            <Text style={{ color: cor.texto, fontWeight: "800", fontSize: 18, minWidth: 28, textAlign: "center" }}>{qtd}</Text>
            <Botao titulo="+" variante="texto" accessibilityLabel="Aumentar" onPress={() => setQtd((q) => Math.min(p.estoque, q + 1))} estilo={{ minWidth: 40 }} />
          </View>
          <Botao
            titulo={`Adicionar · ${reais(precoFinal(p) * qtd)}`}
            estilo={{ flex: 1 }}
            onPress={() => {
              adicionar(p, qtd, gelada);
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
              router.back();
            }}
          />
        </View>
      )}
    </View>
  );
}

const st = StyleSheet.create({
  foto: { height: 280, borderRadius: raio.g, backgroundColor: cor.superficie, padding: espaco.l },
  marca: { color: cor.suave, fontSize: 12, letterSpacing: 1.5, marginTop: espaco.l, fontWeight: "600" },
  promo: { color: cor.marca, backgroundColor: "rgba(251,191,36,0.1)", padding: espaco.m, borderRadius: raio.p, marginTop: espaco.m, overflow: "hidden" },
  ficha: { marginTop: espaco.s, backgroundColor: cor.superficie, borderRadius: raio.m, paddingHorizontal: espaco.l },
  linhaFicha: { flexDirection: "row", justifyContent: "space-between", gap: espaco.l, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: cor.borda },
  barra: { position: "absolute", left: 0, right: 0, bottom: 0, flexDirection: "row", gap: espaco.m, padding: espaco.l, backgroundColor: cor.superficie, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: cor.borda },
  qtd: { flexDirection: "row", alignItems: "center", backgroundColor: cor.superficie2, borderRadius: raio.m, paddingHorizontal: 4 },
});
