import { useMemo, useState } from "react";
import { FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Cabecalho } from "@/componentes/cabecalho";
import { ProdutoCard } from "@/componentes/produto-card";
import { Botao, Carregando, Vazio } from "@/componentes/ui";
import { useLoja } from "@/contexto/loja";
import { cor, espaco, fonte, raio } from "@/tema";

export default function Inicio() {
  const { produtos, categorias, carregando, erro, recarregar, filial } = useLoja();
  const { width } = useWindowDimensions();
  const [atualizando, setAtualizando] = useState(false);
  const colunas = width >= 700 ? 3 : 2;
  const largura = (width - espaco.l * 2 - espaco.s * (colunas - 1)) / colunas;

  const ofertas = useMemo(() => produtos.filter((p) => p.promocao && p.estoque > 0), [produtos]);
  const destaques = useMemo(() => produtos.filter((p) => p.destaque && p.estoque > 0).slice(0, 12), [produtos]);

  if (erro && !produtos.length) return <Vazio titulo="Não foi possível carregar" texto={erro} acao={<Botao titulo="Tentar de novo" onPress={recarregar} />} />;
  if (carregando && !produtos.length) return <Carregando texto="Abrindo a adega…" />;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: cor.fundo }}
      contentContainerStyle={{ paddingBottom: 40 }}
      contentInsetAdjustmentBehavior="automatic"
      refreshControl={
        <RefreshControl
          tintColor={cor.marca}
          colors={[cor.marca]}
          progressBackgroundColor={cor.superficie}
          refreshing={atualizando}
          onRefresh={async () => {
            setAtualizando(true);
            await recarregar().finally(() => setAtualizando(false));
          }}
        />
      }
    >
      <Cabecalho titulo="SuaAdega24hrs" />

      <Pressable accessibilityRole="search" onPress={() => router.push("/buscar")} style={st.busca}>
        <Ionicons name="search" size={18} color={cor.suave} />
        <Text style={{ color: cor.apagado, fontSize: 15 }}>Buscar cerveja, gelo, chocolate…</Text>
      </Pressable>

      <View style={st.banner}>
        <Text style={{ color: cor.marca, fontSize: 12, fontWeight: "700", letterSpacing: 1 }}>ABERTO 24 HORAS</Text>
        <Text style={[fonte.titulo, { fontSize: 24, marginTop: 4 }]}>Bebida gelada,{"\n"}a qualquer hora.</Text>
        {filial ? (
          <Text style={[fonte.pequeno, { marginTop: 6 }]}>
            Retirada no balcão ou entrega pela {filial.nome}. Pedido mínimo R$ {filial.pedido_minimo.toFixed(2).replace(".", ",")}.
          </Text>
        ) : null}
      </View>

      <Text style={st.secao}>Categorias</Text>
      <FlatList
        horizontal
        data={categorias}
        keyExtractor={(c) => c.id}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: espaco.l, gap: espaco.s }}
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push({ pathname: "/categoria/[slug]", params: { slug: item.slug, nome: item.nome } })}
            android_ripple={{ color: "rgba(255,255,255,0.1)" }}
            style={st.categoria}
          >
            <Text style={{ fontSize: 26 }}>{item.icone ?? "🛒"}</Text>
            <Text numberOfLines={2} style={{ color: cor.texto, fontSize: 12, textAlign: "center", marginTop: 6 }}>
              {item.nome}
            </Text>
          </Pressable>
        )}
      />

      {ofertas.length > 0 && (
        <>
          <Text style={st.secao}>Ofertas enquanto durar o lote</Text>
          <FlatList
            horizontal
            data={ofertas}
            keyExtractor={(p) => p.id}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: espaco.l, gap: espaco.s }}
            renderItem={({ item }) => <ProdutoCard produto={item} largura={Math.min(170, largura)} />}
          />
        </>
      )}

      <Text style={st.secao}>Mais pedidos</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: espaco.s, paddingHorizontal: espaco.l }}>
        {destaques.map((p) => (
          <ProdutoCard key={p.id} produto={p} largura={largura} />
        ))}
      </View>
    </ScrollView>
  );
}

const st = StyleSheet.create({
  busca: { marginHorizontal: espaco.l, height: 46, borderRadius: raio.m, backgroundColor: cor.superficie, flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 14, borderWidth: StyleSheet.hairlineWidth, borderColor: cor.borda },
  banner: { margin: espaco.l, padding: espaco.xl, borderRadius: raio.g, backgroundColor: "#22190a", borderWidth: 1, borderColor: "rgba(251,191,36,0.25)" },
  secao: { ...fonte.subtitulo, paddingHorizontal: espaco.l, marginTop: espaco.xl, marginBottom: espaco.m },
  categoria: { width: 92, height: 96, borderRadius: raio.m, backgroundColor: cor.superficie, alignItems: "center", justifyContent: "center", padding: 8, borderWidth: StyleSheet.hairlineWidth, borderColor: cor.borda, overflow: "hidden" },
});
