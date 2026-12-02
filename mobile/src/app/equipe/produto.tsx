import { useEffect, useState } from "react";
import { Alert, KeyboardAvoidingView, Platform, ScrollView, Switch, Text, View } from "react-native";
import { router, Stack, useLocalSearchParams } from "expo-router";
import * as Haptics from "expo-haptics";
import { Botao, Campo, Carregando, Cartao, Chip } from "@/componentes/ui";
import { useLoja } from "@/contexto/loja";
import { listarProdutosCadastro, salvarProduto } from "@/lib/dados";
import { cor, espaco, fonte } from "@/tema";

/** Cadastro (C), edição (U) e desativação (D lógico: "fora de linha") de produto. A leitura (R) é a lista. */
export default function ProdutoForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { categorias, recarregar } = useLoja();
  const [carregando, setCarregando] = useState(!!id);
  const [salvando, setSalvando] = useState(false);
  const [nome, setNome] = useState("");
  const [marca, setMarca] = useState("");
  const [categoria, setCategoria] = useState<string | null>(null);
  const [ean, setEan] = useState("");
  const [sku, setSku] = useState("");
  const [volumeMl, setVolumeMl] = useState("");
  const [preco, setPreco] = useState("");
  const [gelada, setGelada] = useState(false);
  const [ativo, setAtivo] = useState(true);
  const [tentou, setTentou] = useState(false);

  useEffect(() => {
    if (!id) return;
    listarProdutosCadastro()
      .then((l) => {
        const p = l.find((x) => x.id === id);
        if (!p) return;
        setNome(p.nome);
        setMarca(p.marca ?? "");
        setCategoria(p.categoria_id);
        setEan(p.ean ?? "");
        setSku(p.sku ?? "");
        setVolumeMl(p.volume_ml ? String(p.volume_ml) : "");
        setPreco(p.preco.toFixed(2).replace(".", ","));
        setGelada(p.vende_gelada);
        setAtivo(p.ativo);
      })
      .finally(() => setCarregando(false));
  }, [id]);

  const valorPreco = Number(preco.replace(/\./g, "").replace(",", "."));
  const erroNome = nome.trim().length < 3 ? "Nome com pelo menos 3 letras." : null;
  const erroPreco = !(valorPreco > 0) ? "Preço maior que zero." : null;
  const erroEan = ean && !/^\d{8,14}$/.test(ean) ? "EAN com 8 a 14 números." : null;

  async function salvar() {
    setTentou(true);
    if (erroNome || erroPreco || erroEan || !categoria) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      return;
    }
    setSalvando(true);
    try {
      await salvarProduto({
        id,
        nome,
        marca: marca || null,
        categoria_id: categoria,
        ean: ean || null,
        sku: sku || null,
        volume_ml: volumeMl ? parseInt(volumeMl, 10) : null,
        preco: Math.round(valorPreco * 100) / 100,
        vende_gelada: gelada,
        ativo,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      recarregar().catch(() => {});
      router.back();
    } catch (e) {
      Alert.alert("Não foi possível salvar", (e as Error).message);
    } finally {
      setSalvando(false);
    }
  }

  if (carregando) return <Carregando />;
  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1, backgroundColor: cor.fundo }}>
      <Stack.Screen options={{ title: id ? "Editar produto" : "Novo produto" }} />
      <ScrollView contentContainerStyle={{ padding: espaco.l, gap: espaco.l, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
        <Cartao estilo={{ gap: espaco.m }}>
          <Campo rotulo="Nome" value={nome} onChangeText={setNome} placeholder="Ex.: Heineken Long Neck 330ml" erro={tentou ? erroNome : null} />
          <Campo rotulo="Marca" value={marca} onChangeText={setMarca} />
          <Text style={fonte.pequeno}>Categoria</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: espaco.s }}>
            {categorias.map((c) => (
              <Chip key={c.id} texto={`${c.icone ?? ""} ${c.nome}`.trim()} ativo={categoria === c.id} onPress={() => setCategoria(c.id)} />
            ))}
          </View>
          {tentou && !categoria ? <Text style={{ color: cor.vermelho, fontSize: 12 }}>Escolha a categoria.</Text> : null}
        </Cartao>
        <Cartao estilo={{ gap: espaco.m }}>
          <View style={{ flexDirection: "row", gap: espaco.s }}>
            <View style={{ flex: 1 }}>
              <Campo rotulo="Preço (R$)" value={preco} onChangeText={setPreco} keyboardType="decimal-pad" placeholder="0,00" erro={tentou ? erroPreco : null} />
            </View>
            <View style={{ flex: 1 }}>
              <Campo rotulo="Volume (ml)" value={volumeMl} onChangeText={(t) => setVolumeMl(t.replace(/\D/g, ""))} keyboardType="number-pad" />
            </View>
          </View>
          <Campo rotulo="EAN (código de barras)" value={ean} onChangeText={(t) => setEan(t.replace(/\D/g, ""))} keyboardType="number-pad" erro={tentou ? erroEan : null} />
          <Campo rotulo="SKU (código interno)" value={sku} onChangeText={setSku} autoCapitalize="characters" />
        </Cartao>
        <Cartao estilo={{ gap: espaco.m }}>
          <Linha texto="Vende gelada" valor={gelada} mudar={setGelada} />
          <Linha texto={ativo ? "À venda nas lojas" : "Fora de linha (some das lojas)"} valor={ativo} mudar={setAtivo} />
        </Cartao>
        <Botao titulo={id ? "Salvar alterações" : "Cadastrar produto"} carregando={salvando} onPress={salvar} />
        {!id ? <Text style={[fonte.pequeno, { textAlign: "center" }]}>O produto novo entra no catálogo da rede. Cada filial lança o estoque dele.</Text> : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Linha({ texto, valor, mudar }: { texto: string; valor: boolean; mudar: (v: boolean) => void }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
      <Text style={{ color: cor.texto, fontSize: 15, flex: 1 }}>{texto}</Text>
      {/* Switch nativo: UISwitch no iOS, Material Switch no Android */}
      <Switch value={valor} onValueChange={mudar} trackColor={{ true: cor.marca, false: cor.superficie2 }} thumbColor={Platform.OS === "android" ? (valor ? "#fff" : cor.suave) : undefined} accessibilityLabel={texto} />
    </View>
  );
}
