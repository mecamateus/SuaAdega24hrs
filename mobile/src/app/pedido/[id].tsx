import { useCallback, useEffect, useRef, useState } from "react";
import { Linking, RefreshControl, ScrollView, Share, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import * as Clipboard from "expo-clipboard";
import * as Haptics from "expo-haptics";
import QRCode from "react-native-qrcode-svg";
import { Botao, Carregando, Cartao, Selo, Vazio } from "@/componentes/ui";
import { api } from "@/lib/api";
import { reais, STATUS_PAGAMENTO, STATUS_PEDIDO } from "@/lib/formatar";
import type { SituacaoPedido, StatusPedido } from "@/lib/tipos";
import { cor, espaco, fonte, raio } from "@/tema";

const ETAPAS: StatusPedido[] = ["pendente", "confirmado", "em_preparo", "pronto", "entregue"];

/** Acompanhamento do pedido: Pix (QR + copia e cola), status ao vivo e envio para o WhatsApp da loja. */
export default function AcompanharPedido() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [p, setP] = useState<SituacaoPedido | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [pagando, setPagando] = useState(false);
  const [copiado, setCopiado] = useState(false);
  const aprovacaoAuto = useRef(false);

  const carregar = useCallback(async () => {
    try {
      setP(await api.situacao(id));
      setErro(null);
    } catch (e) {
      setErro((e as Error).message);
    }
  }, [id]);

  // atualiza sozinho a cada 4 s enquanto o pedido não terminou
  useEffect(() => {
    const primeira = setTimeout(carregar, 0);
    const t = setInterval(carregar, 4000);
    return () => {
      clearTimeout(primeira);
      clearInterval(t);
    };
  }, [carregar]);

  const pagar = useCallback(async () => {
    setPagando(true);
    try {
      await api.pagarDemonstracao(id);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      await carregar();
    } catch {
      // com gateway real a confirmação vem pelo webhook; a tela continua consultando
    } finally {
      setPagando(false);
    }
  }, [id, carregar]);

  // demonstração: o pagamento é aprovado sozinho depois de alguns segundos (como no site)
  useEffect(() => {
    if (p?.status_pagamento !== "aguardando" || aprovacaoAuto.current) return;
    aprovacaoAuto.current = true;
    const t = setTimeout(pagar, 6000);
    return () => clearTimeout(t);
  }, [p?.status_pagamento, pagar]);

  if (erro && !p) return <Vazio titulo="Não foi possível abrir o pedido" texto={erro} acao={<Botao titulo="Tentar de novo" onPress={carregar} />} />;
  if (!p) return <Carregando />;

  const aguardando = p.status_pagamento === "aguardando";
  const cancelado = p.status === "cancelado";
  const etapa = ETAPAS.indexOf(p.status === "em_rota" ? "pronto" : p.status);

  const mensagemWhatsApp = [
    `Olá! Fiz o pedido #${p.numero} pelo app SuaAdega24hrs.`,
    ...p.itens.map((i) => `• ${i.quantidade}x ${i.nome}${i.gelada ? " (gelada)" : ""}`),
    `Total: ${reais(p.total)} — ${p.tipo_entrega === "entrega" ? "entrega" : "retirada no balcão"}`,
    `Situação: ${STATUS_PEDIDO[p.status]} / ${STATUS_PAGAMENTO[p.status_pagamento]}`,
  ].join("\n");

  async function enviarWhatsApp() {
    const numero = p?.loja?.whatsapp?.replace(/\D/g, "");
    const url = numero ? `https://wa.me/55${numero.replace(/^55/, "")}?text=${encodeURIComponent(mensagemWhatsApp)}` : null;
    if (url && (await Linking.canOpenURL(url).catch(() => false))) await Linking.openURL(url);
    else await Share.share({ message: mensagemWhatsApp }); // folha de compartilhar nativa do sistema
  }

  return (
    <ScrollView style={{ backgroundColor: cor.fundo }} contentContainerStyle={{ padding: espaco.l, gap: espaco.l, paddingBottom: 60 }} refreshControl={<RefreshControl refreshing={false} onRefresh={carregar} tintColor={cor.marca} colors={[cor.marca]} />}>
      <View>
        <Text style={fonte.titulo}>Pedido #{p.numero}</Text>
        <Text style={fonte.pequeno}>{p.loja?.nome}</Text>
        <View style={{ flexDirection: "row", gap: 6, marginTop: 8 }}>
          <Selo texto={STATUS_PEDIDO[p.status]} tom={cancelado ? "vermelho" : p.status === "entregue" ? "verde" : "marca"} />
          <Selo texto={STATUS_PAGAMENTO[p.status_pagamento]} tom={p.status_pagamento === "pago" ? "verde" : aguardando ? "azul" : "neutro"} />
        </View>
      </View>

      {aguardando && p.forma_pagamento === "pix" && p.pix_copia_cola ? (
        <Cartao estilo={{ alignItems: "center", gap: espaco.m }}>
          <Text style={fonte.subtitulo}>Pague com Pix</Text>
          <View style={st.qr} accessibilityLabel="QR Code do Pix">
            <QRCode value={p.pix_copia_cola} size={210} backgroundColor="#ffffff" color="#000000" />
          </View>
          <Text style={{ color: cor.texto, fontSize: 22, fontWeight: "800" }}>{reais(p.total)}</Text>
          <Botao
            titulo={copiado ? "Código copiado!" : "Copiar Pix copia e cola"}
            variante="secundario"
            estilo={{ alignSelf: "stretch" }}
            onPress={async () => {
              await Clipboard.setStringAsync(p.pix_copia_cola!);
              setCopiado(true);
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
            }}
          />
          <Botao titulo="Já paguei" carregando={pagando} estilo={{ alignSelf: "stretch" }} onPress={pagar} />
          <Text style={[fonte.pequeno, { textAlign: "center" }]}>Demonstração: o pagamento é aprovado automaticamente em alguns segundos.</Text>
        </Cartao>
      ) : aguardando ? (
        <Cartao estilo={{ alignItems: "center", gap: espaco.m }}>
          <Text style={fonte.subtitulo}>Processando pagamento…</Text>
          <Botao titulo="Concluir pagamento" carregando={pagando} estilo={{ alignSelf: "stretch" }} onPress={pagar} />
        </Cartao>
      ) : null}

      {!cancelado && !aguardando ? (
        <Cartao estilo={{ gap: espaco.m }}>
          <Text style={fonte.subtitulo}>Andamento</Text>
          {ETAPAS.map((e, i) => (
            <View key={e} style={{ flexDirection: "row", alignItems: "center", gap: espaco.m }}>
              <View style={[st.ponto, i <= etapa && { backgroundColor: cor.marca, borderColor: cor.marca }]} />
              <Text style={{ color: i <= etapa ? cor.texto : cor.apagado, fontWeight: i === etapa ? "700" : "400" }}>
                {e === "pronto" && p.tipo_entrega === "entrega" ? "Pronto / saiu para entrega" : STATUS_PEDIDO[e]}
              </Text>
            </View>
          ))}
          <Botao titulo="Enviar pedido no WhatsApp da loja" onPress={enviarWhatsApp} estilo={{ backgroundColor: "#22c55e", marginTop: 6 }} />
        </Cartao>
      ) : null}

      <Cartao estilo={{ gap: 8 }}>
        <Text style={fonte.subtitulo}>Itens</Text>
        {p.itens.map((i, k) => (
          <View key={k} style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}>
            <Text style={{ color: cor.texto, flex: 1 }}>
              {i.quantidade}× {i.nome}
              {i.gelada ? " ❄" : ""}
            </Text>
            <Text style={{ color: cor.suave }}>{reais(i.preco_unitario * i.quantidade)}</Text>
          </View>
        ))}
        {p.taxa_entrega > 0 ? (
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <Text style={{ color: cor.suave }}>Entrega</Text>
            <Text style={{ color: cor.suave }}>{reais(p.taxa_entrega)}</Text>
          </View>
        ) : null}
        <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 4 }}>
          <Text style={{ color: cor.texto, fontWeight: "700" }}>Total</Text>
          <Text style={{ color: cor.texto, fontWeight: "800" }}>{reais(p.total)}</Text>
        </View>
      </Cartao>
    </ScrollView>
  );
}

const st = StyleSheet.create({
  qr: { padding: 14, backgroundColor: "#fff", borderRadius: raio.m },
  ponto: { width: 14, height: 14, borderRadius: 7, borderWidth: 2, borderColor: cor.apagado },
});
