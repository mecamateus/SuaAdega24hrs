import { useCallback, useEffect, useState } from "react";
import { ActionSheetIOS, Alert, FlatList, Platform, RefreshControl, StyleSheet, Text, View } from "react-native";
import * as Haptics from "expo-haptics";
import { SeletorLojaEquipe, useLojaEquipe } from "@/componentes/seletor-loja-equipe";
import { Botao, Chip, Selo, Vazio } from "@/componentes/ui";
import { cancelarPedido, mudarStatus, pedidosDaLoja } from "@/lib/dados";
import { dataHora, proximoStatus, reais, STATUS_PAGAMENTO, STATUS_PEDIDO } from "@/lib/formatar";
import type { PedidoEquipe } from "@/lib/tipos";
import { cor, espaco, raio } from "@/tema";

/** Pedidos da filial (RLS: cada admin de filial só enxerga a sua). Avança o status ou cancela. */
export default function PedidosEquipe() {
  const { lojaId, fixa, setLojaId } = useLojaEquipe();
  const [abertos, setAbertos] = useState(true);
  const [lista, setLista] = useState<PedidoEquipe[]>([]);
  const [carregando, setCarregando] = useState(false);
  const [ocupado, setOcupado] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    if (!lojaId) return;
    setCarregando(true);
    try {
      setLista(await pedidosDaLoja(lojaId, abertos));
    } catch (e) {
      Alert.alert("Erro", (e as Error).message);
    } finally {
      setCarregando(false);
    }
  }, [lojaId, abertos]);

  useEffect(() => {
    const primeira = setTimeout(carregar, 0);
    const t = setInterval(carregar, 15000);
    return () => {
      clearTimeout(primeira);
      clearInterval(t);
    };
  }, [carregar]);

  async function executar(id: string, fn: () => Promise<void>) {
    setOcupado(id);
    try {
      await fn();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      await carregar();
    } catch (e) {
      Alert.alert("Não foi possível", (e as Error).message);
    } finally {
      setOcupado(null);
    }
  }

  function confirmarCancelamento(p: PedidoEquipe) {
    const cancelar = () => executar(p.id, () => cancelarPedido(p.id));
    // iOS: action sheet nativo; Android: diálogo Material
    if (Platform.OS === "ios")
      ActionSheetIOS.showActionSheetWithOptions(
        { title: `Cancelar o pedido #${p.numero}?`, message: "O estoque volta para a filial.", options: ["Voltar", "Cancelar pedido"], destructiveButtonIndex: 1, cancelButtonIndex: 0 },
        (i) => i === 1 && cancelar(),
      );
    else Alert.alert(`Cancelar o pedido #${p.numero}?`, "O estoque volta para a filial.", [{ text: "Voltar", style: "cancel" }, { text: "Cancelar pedido", style: "destructive", onPress: cancelar }]);
  }

  return (
    <View style={{ flex: 1, backgroundColor: cor.fundo }}>
      {!fixa && <SeletorLojaEquipe lojaId={lojaId} setLojaId={setLojaId} />}
      <View style={{ flexDirection: "row", gap: espaco.s, paddingHorizontal: espaco.l, paddingVertical: espaco.s }}>
        <Chip texto="Em aberto" ativo={abertos} onPress={() => setAbertos(true)} />
        <Chip texto="Todos" ativo={!abertos} onPress={() => setAbertos(false)} />
      </View>
      <FlatList
        data={lista}
        keyExtractor={(p) => p.id}
        contentContainerStyle={{ padding: espaco.l, gap: espaco.s, flexGrow: 1 }}
        refreshControl={<RefreshControl refreshing={carregando} onRefresh={carregar} tintColor={cor.marca} colors={[cor.marca]} />}
        ListEmptyComponent={!carregando ? <Vazio titulo="Nenhum pedido" texto={abertos ? "Não há pedidos em aberto nesta filial." : undefined} /> : undefined}
        renderItem={({ item: p }) => {
          const proximo = proximoStatus(p.status, p.tipo_entrega);
          const aguardando = p.status_pagamento === "aguardando";
          const fim = p.status === "entregue" || p.status === "cancelado";
          return (
            <View style={st.card}>
              <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <Text style={{ color: cor.texto, fontWeight: "800", fontSize: 16 }}>#{p.numero}</Text>
                <Text style={{ color: cor.texto, fontWeight: "700" }}>{reais(p.total)}</Text>
              </View>
              <Text style={{ color: cor.suave, fontSize: 13 }}>
                {p.cliente_nome ?? "Balcão"} · {p.canal.toUpperCase()} · {p.tipo_entrega === "entrega" ? "Entrega" : "Retirada"} · {dataHora(p.created_at)}
              </Text>
              <Text style={{ color: cor.texto, fontSize: 13 }} numberOfLines={2}>
                {p.itens_pedido.map((i) => `${i.quantidade}× ${i.nome}`).join(", ")}
              </Text>
              <View style={{ flexDirection: "row", gap: 6 }}>
                <Selo texto={STATUS_PEDIDO[p.status]} tom={p.status === "cancelado" ? "vermelho" : p.status === "entregue" ? "verde" : "marca"} />
                {p.status_pagamento !== "nao_se_aplica" ? <Selo texto={STATUS_PAGAMENTO[p.status_pagamento]} tom={p.status_pagamento === "pago" ? "verde" : "azul"} /> : null}
              </View>
              {!fim && (
                <View style={{ flexDirection: "row", gap: espaco.s, marginTop: 4 }}>
                  {proximo ? (
                    <Botao
                      titulo={aguardando ? "Aguardando pagamento" : `Marcar: ${STATUS_PEDIDO[proximo]}`}
                      disabled={aguardando}
                      carregando={ocupado === p.id}
                      estilo={{ flex: 1, minHeight: 42 }}
                      onPress={() => executar(p.id, () => mudarStatus(p.id, p.status, proximo))}
                    />
                  ) : null}
                  <Botao titulo="Cancelar" variante="perigo" estilo={{ minHeight: 42 }} onPress={() => confirmarCancelamento(p)} />
                </View>
              )}
            </View>
          );
        }}
      />
    </View>
  );
}

const st = StyleSheet.create({
  card: { backgroundColor: cor.superficie, borderRadius: raio.m, padding: espaco.l, gap: 6, borderWidth: StyleSheet.hairlineWidth, borderColor: cor.borda },
});
