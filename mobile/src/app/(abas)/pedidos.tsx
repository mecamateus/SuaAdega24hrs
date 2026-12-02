import { useCallback, useState } from "react";
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Cabecalho } from "@/componentes/cabecalho";
import { Selo, Vazio, Botao } from "@/componentes/ui";
import { api } from "@/lib/api";
import { dataHora, reais, STATUS_PEDIDO } from "@/lib/formatar";
import { meusPedidos, type PedidoLocal } from "@/lib/meus-pedidos";
import type { StatusPedido } from "@/lib/tipos";
import { cor, espaco, raio } from "@/tema";

type Linha = PedidoLocal & { status?: StatusPedido };

export default function Pedidos() {
  const [lista, setLista] = useState<Linha[]>([]);
  const [atualizando, setAtualizando] = useState(false);

  const carregar = useCallback(async () => {
    const locais = await meusPedidos();
    setLista(locais);
    const comStatus = await Promise.all(locais.slice(0, 10).map(async (p) => ({ ...p, status: (await api.situacao(p.id).catch(() => null))?.status })));
    setLista([...comStatus, ...locais.slice(10)]);
  }, []);

  useFocusEffect(
    useCallback(() => {
      carregar();
    }, [carregar]),
  );

  return (
    <View style={{ flex: 1, backgroundColor: cor.fundo }}>
      <Cabecalho titulo="Meus pedidos" mostrarFilial={false} />
      <FlatList
        data={lista}
        keyExtractor={(p) => p.id}
        contentContainerStyle={{ padding: espaco.l, gap: espaco.s, flexGrow: 1 }}
        refreshControl={
          <RefreshControl
            tintColor={cor.marca}
            colors={[cor.marca]}
            refreshing={atualizando}
            onRefresh={async () => {
              setAtualizando(true);
              await carregar().finally(() => setAtualizando(false));
            }}
          />
        }
        ListEmptyComponent={<Vazio titulo="Nenhum pedido ainda" texto="Os pedidos feitos neste celular aparecem aqui." acao={<Botao titulo="Fazer um pedido" onPress={() => router.navigate("/")} />} />}
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push({ pathname: "/pedido/[id]", params: { id: item.id } })}
            android_ripple={{ color: "rgba(255,255,255,0.08)" }}
            style={st.linha}
          >
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={{ color: cor.texto, fontWeight: "700", fontSize: 16 }}>Pedido #{item.numero}</Text>
              <Text style={{ color: cor.suave, fontSize: 13 }}>
                {item.filial} · {dataHora(item.criado_em)}
              </Text>
              {item.status ? <Selo texto={STATUS_PEDIDO[item.status]} tom={item.status === "entregue" ? "verde" : item.status === "cancelado" ? "vermelho" : "marca"} /> : null}
            </View>
            <Text style={{ color: cor.texto, fontWeight: "700" }}>{reais(item.total)}</Text>
            <Ionicons name="chevron-forward" size={18} color={cor.apagado} />
          </Pressable>
        )}
      />
    </View>
  );
}

const st = StyleSheet.create({
  linha: { flexDirection: "row", alignItems: "center", gap: espaco.m, backgroundColor: cor.superficie, borderRadius: raio.m, padding: espaco.l, borderWidth: StyleSheet.hairlineWidth, borderColor: cor.borda, overflow: "hidden" },
});
