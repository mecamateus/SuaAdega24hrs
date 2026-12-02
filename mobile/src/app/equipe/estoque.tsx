import { useCallback, useEffect, useMemo, useState } from "react";
import { Alert, FlatList, KeyboardAvoidingView, Modal, Platform, Pressable, RefreshControl, StyleSheet, Text, TextInput, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { SeletorLojaEquipe, useLojaEquipe } from "@/componentes/seletor-loja-equipe";
import { Botao, Campo, Chip, Selo, Vazio } from "@/componentes/ui";
import { urlImagem } from "@/lib/config";
import { estoqueDaLoja, movimentarEstoque, type LinhaEstoque } from "@/lib/dados";
import { cor, espaco, fonte, raio } from "@/tema";

const TIPOS = [
  { id: "entrada", nome: "Entrada" },
  { id: "saida", nome: "Saída" },
  { id: "perda", nome: "Perda" },
  { id: "ajuste", nome: "Ajuste (+/−)" },
] as const;

export default function Estoque() {
  const { codigo } = useLocalSearchParams<{ codigo?: string }>();
  const { lojaId, fixa, setLojaId } = useLojaEquipe();
  const [linhas, setLinhas] = useState<LinhaEstoque[]>([]);
  const [busca, setBusca] = useState("");
  const [soBaixo, setSoBaixo] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [editando, setEditando] = useState<LinhaEstoque | null>(null);

  const carregar = useCallback(async () => {
    if (!lojaId) return;
    setCarregando(true);
    try {
      setLinhas(await estoqueDaLoja(lojaId));
    } catch (e) {
      Alert.alert("Erro", (e as Error).message);
    } finally {
      setCarregando(false);
    }
  }, [lojaId]);

  useEffect(() => {
    const t = setTimeout(carregar, 0);
    return () => clearTimeout(t);
  }, [carregar]);

  // veio do leitor de código de barras: o produto lido abre direto (derivado do parâmetro da rota)
  const doCodigo = codigo && linhas.length ? (linhas.find((x) => x.produto.ean === codigo || x.produto.sku === codigo) ?? null) : null;
  useEffect(() => {
    if (codigo && linhas.length && !doCodigo) {
      Alert.alert("Código não encontrado", `Nenhum produto com o código ${codigo} no estoque desta filial.`);
      router.setParams({ codigo: undefined });
    }
  }, [codigo, linhas, doCodigo]);
  const aberto = editando ?? doCodigo;
  const fecharEdicao = () => {
    setEditando(null);
    if (codigo) router.setParams({ codigo: undefined });
  };

  const visiveis = useMemo(() => {
    const t = busca.trim().toLowerCase();
    return linhas.filter((l) => (!soBaixo || l.quantidade <= l.minimo) && (!t || l.produto.nome.toLowerCase().includes(t) || l.produto.ean?.includes(t) || l.produto.sku?.toLowerCase().includes(t)));
  }, [linhas, busca, soBaixo]);

  return (
    <View style={{ flex: 1, backgroundColor: cor.fundo }}>
      {!fixa && <SeletorLojaEquipe lojaId={lojaId} setLojaId={setLojaId} />}
      <View style={{ flexDirection: "row", gap: espaco.s, paddingHorizontal: espaco.l, alignItems: "center" }}>
        <View style={st.busca}>
          <Ionicons name="search" size={16} color={cor.suave} />
          <TextInput value={busca} onChangeText={setBusca} placeholder="Nome, EAN ou SKU" placeholderTextColor={cor.apagado} style={{ flex: 1, color: cor.texto }} accessibilityLabel="Buscar no estoque" />
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Ler código de barras" onPress={() => router.push("/equipe/scanner")} style={st.scan}>
          <Ionicons name="barcode-outline" size={24} color={cor.sobreMarca} />
        </Pressable>
      </View>
      <View style={{ flexDirection: "row", gap: espaco.s, paddingHorizontal: espaco.l, paddingTop: espaco.s }}>
        <Chip texto="Todos" ativo={!soBaixo} onPress={() => setSoBaixo(false)} />
        <Chip texto="Abaixo do mínimo" ativo={soBaixo} onPress={() => setSoBaixo(true)} />
      </View>
      <FlatList
        data={visiveis}
        keyExtractor={(l) => l.produto_id}
        initialNumToRender={20}
        contentContainerStyle={{ padding: espaco.l, gap: espaco.s, flexGrow: 1 }}
        refreshControl={<RefreshControl refreshing={carregando} onRefresh={carregar} tintColor={cor.marca} colors={[cor.marca]} />}
        ListEmptyComponent={!carregando ? <Vazio titulo="Nada encontrado" /> : undefined}
        renderItem={({ item: l }) => {
          const img = urlImagem(l.produto.imagem_url);
          const baixo = l.quantidade <= l.minimo;
          return (
            <Pressable accessibilityRole="button" onPress={() => setEditando(l)} android_ripple={{ color: "rgba(255,255,255,0.08)" }} style={st.linha}>
              <View style={st.foto}>{img ? <Image source={img} alt="" style={{ width: "100%", height: "100%" }} contentFit="contain" /> : null}</View>
              <View style={{ flex: 1 }}>
                <Text numberOfLines={1} style={{ color: cor.texto }}>
                  {l.produto.nome}
                </Text>
                <Text style={{ color: cor.apagado, fontSize: 12 }}>
                  {l.produto.sku ?? "—"} · mín. {l.minimo}
                </Text>
              </View>
              <Selo texto={String(l.quantidade)} tom={baixo ? "vermelho" : "verde"} />
            </Pressable>
          );
        }}
      />
      {aberto && lojaId ? (
        <Movimentar
          linha={aberto}
          fechar={fecharEdicao}
          salvar={async (tipo, qtd, obs) => {
            await movimentarEstoque(lojaId, aberto.produto_id, tipo, qtd, obs);
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
            fecharEdicao();
            await carregar();
          }}
        />
      ) : null}
    </View>
  );
}

function Movimentar({ linha, fechar, salvar }: { linha: LinhaEstoque; fechar: () => void; salvar: (t: (typeof TIPOS)[number]["id"], q: number, obs: string) => Promise<void> }) {
  const [tipo, setTipo] = useState<(typeof TIPOS)[number]["id"]>("entrada");
  const [qtd, setQtd] = useState("");
  const [obs, setObs] = useState("");
  const [salvando, setSalvando] = useState(false);
  const n = parseInt(qtd.replace(/[^\d-]/g, ""), 10);
  const valido = Number.isInteger(n) && n !== 0 && (tipo === "ajuste" || n > 0);
  return (
    <Modal visible animationType="slide" presentationStyle={Platform.OS === "ios" ? "pageSheet" : undefined} transparent={Platform.OS !== "ios"} onRequestClose={fechar}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={[{ flex: 1, justifyContent: "flex-end" }, Platform.OS !== "ios" && { backgroundColor: "rgba(0,0,0,0.6)" }]}>
        <View style={st.folha}>
          <Text style={fonte.subtitulo}>{linha.produto.nome}</Text>
          <Text style={fonte.pequeno}>Saldo atual: {linha.quantidade}</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: espaco.s }}>
            {TIPOS.map((t) => (
              <Chip key={t.id} texto={t.nome} ativo={tipo === t.id} onPress={() => setTipo(t.id)} />
            ))}
          </View>
          <Campo rotulo={tipo === "ajuste" ? "Quantidade (use − para diminuir)" : "Quantidade"} value={qtd} onChangeText={setQtd} keyboardType={tipo === "ajuste" ? "numbers-and-punctuation" : "number-pad"} autoFocus />
          <Campo rotulo="Observação" value={obs} onChangeText={setObs} placeholder={tipo === "perda" ? "Ex.: garrafa quebrada" : "Opcional"} />
          <View style={{ flexDirection: "row", gap: espaco.s }}>
            <Botao titulo="Fechar" variante="secundario" estilo={{ flex: 1 }} onPress={fechar} />
            <Botao
              titulo="Salvar"
              estilo={{ flex: 1 }}
              disabled={!valido}
              carregando={salvando}
              onPress={async () => {
                setSalvando(true);
                try {
                  await salvar(tipo, n, obs);
                } catch (e) {
                  Alert.alert("Não foi possível", (e as Error).message);
                } finally {
                  setSalvando(false);
                }
              }}
            />
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const st = StyleSheet.create({
  busca: { flex: 1, height: 44, borderRadius: raio.m, backgroundColor: cor.superficie, flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, borderWidth: 1, borderColor: cor.borda },
  scan: { width: 44, height: 44, borderRadius: raio.m, backgroundColor: cor.marca, alignItems: "center", justifyContent: "center" },
  linha: { flexDirection: "row", alignItems: "center", gap: espaco.m, backgroundColor: cor.superficie, borderRadius: raio.m, padding: espaco.m, overflow: "hidden" },
  foto: { width: 42, height: 42, borderRadius: 8, backgroundColor: "#1d1a17", padding: 3 },
  folha: { backgroundColor: cor.superficie, padding: espaco.xl, gap: espaco.m, borderTopLeftRadius: raio.g, borderTopRightRadius: raio.g, paddingBottom: 40 },
});
