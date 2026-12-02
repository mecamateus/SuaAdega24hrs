import { useEffect, useMemo, useState } from "react";
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Haptics from "expo-haptics";
import { Botao, Campo, Cartao, Chip } from "@/componentes/ui";
import { useCarrinho } from "@/contexto/carrinho";
import { useLoja } from "@/contexto/loja";
import { api } from "@/lib/api";
import { resumoPedido } from "@/lib/carrinho";
import { mascaraTelefone, reais, somenteDigitos } from "@/lib/formatar";
import { guardarPedido } from "@/lib/meus-pedidos";
import { validarCheckout } from "@/lib/validar";
import { cor, espaco, fonte } from "@/tema";

const PAGAMENTOS = [
  { id: "pix", nome: "Pix" },
  { id: "credito", nome: "Cartão de crédito" },
  { id: "nupay", nome: "NuPay" },
] as const;
const CHAVE_CLIENTE = "sa24:cliente";

export default function Checkout() {
  const { itens, limpar } = useCarrinho();
  const { filial } = useLoja();
  const [nome, setNome] = useState("");
  const [telefone, setTelefone] = useState("");
  const [entrega, setEntrega] = useState(false);
  const [logradouro, setLogradouro] = useState("");
  const [numero, setNumero] = useState("");
  const [complemento, setComplemento] = useState("");
  const [bairro, setBairro] = useState("");
  const [pagamento, setPagamento] = useState<(typeof PAGAMENTOS)[number]["id"]>("pix");
  const [observacao, setObservacao] = useState("");
  const [tentou, setTentou] = useState(false);
  const [enviando, setEnviando] = useState(false);

  // lembra nome e WhatsApp do último pedido neste aparelho
  useEffect(() => {
    AsyncStorage.getItem(CHAVE_CLIENTE).then((v) => {
      if (!v) return;
      const c = JSON.parse(v) as { nome: string; telefone: string };
      setNome(c.nome);
      setTelefone(mascaraTelefone(c.telefone));
    });
  }, []);

  const resumo = useMemo(() => resumoPedido(itens, filial?.taxa_entrega ?? 0, entrega, filial?.pedido_minimo ?? 0), [itens, filial, entrega]);
  const erros = validarCheckout({ nome, telefone, entrega, logradouro, numero, bairro });
  const mostrar = (k: keyof typeof erros) => (tentou ? erros[k] : null);

  async function finalizar() {
    setTentou(true);
    if (Object.keys(erros).length || !filial) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      return;
    }
    setEnviando(true);
    try {
      const r = await api.criarPedido({
        loja_slug: filial.slug,
        itens: itens.map((i) => ({ produto_id: i.produto_id, quantidade: i.quantidade, gelada: i.gelada })),
        forma_pagamento: pagamento,
        tipo_entrega: entrega ? "entrega" : "retirada",
        cliente: { nome: nome.trim(), telefone: somenteDigitos(telefone) },
        endereco: entrega ? { logradouro, numero, complemento, bairro } : undefined,
        observacao: observacao.trim() || undefined,
      });
      await guardarPedido({ id: r.id, numero: r.numero, total: r.total, filial: filial.nome, criado_em: new Date().toISOString() });
      AsyncStorage.setItem(CHAVE_CLIENTE, JSON.stringify({ nome: nome.trim(), telefone: somenteDigitos(telefone) }));
      limpar();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      router.dismissAll();
      router.push({ pathname: "/pedido/[id]", params: { id: r.id } });
    } catch (e) {
      Alert.alert("Pedido não enviado", (e as Error).message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1, backgroundColor: cor.fundo }} keyboardVerticalOffset={90}>
      <ScrollView contentContainerStyle={{ padding: espaco.l, gap: espaco.l, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
        <Cartao estilo={{ gap: espaco.m }}>
          <Text style={fonte.subtitulo}>Seus dados</Text>
          <Campo rotulo="Nome" value={nome} onChangeText={setNome} autoComplete="name" textContentType="name" erro={mostrar("nome")} />
          <Campo
            rotulo="WhatsApp"
            value={telefone}
            onChangeText={(t) => setTelefone(mascaraTelefone(t))}
            keyboardType="phone-pad"
            autoComplete="tel"
            textContentType="telephoneNumber"
            placeholder="(31) 99999-9999"
            erro={mostrar("telefone")}
          />
        </Cartao>

        <Cartao estilo={{ gap: espaco.m }}>
          <Text style={fonte.subtitulo}>Como quer receber?</Text>
          <View style={{ flexDirection: "row", gap: espaco.s }}>
            <Chip texto="Retirar no balcão" ativo={!entrega} onPress={() => setEntrega(false)} />
            <Chip texto={`Entrega · ${reais(filial?.taxa_entrega ?? 0)}`} ativo={entrega} onPress={() => setEntrega(true)} />
          </View>
          {entrega && (
            <>
              <Campo rotulo="Rua" value={logradouro} onChangeText={setLogradouro} autoComplete="street-address" erro={mostrar("logradouro")} />
              <View style={{ flexDirection: "row", gap: espaco.s }}>
                <View style={{ width: 110 }}>
                  <Campo rotulo="Número" value={numero} onChangeText={setNumero} keyboardType="number-pad" erro={mostrar("numero")} />
                </View>
                <View style={{ flex: 1 }}>
                  <Campo rotulo="Complemento" value={complemento} onChangeText={setComplemento} />
                </View>
              </View>
              <Campo rotulo="Bairro" value={bairro} onChangeText={setBairro} erro={mostrar("bairro")} />
            </>
          )}
        </Cartao>

        <Cartao estilo={{ gap: espaco.m }}>
          <Text style={fonte.subtitulo}>Pagamento</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: espaco.s }}>
            {PAGAMENTOS.map((f) => (
              <Chip key={f.id} texto={f.nome} ativo={pagamento === f.id} onPress={() => setPagamento(f.id)} />
            ))}
          </View>
          <Text style={fonte.pequeno}>{pagamento === "pix" ? "O QR Code aparece na próxima tela." : "Pagamento online na próxima tela."} Demonstração: nenhum valor é cobrado.</Text>
          <Campo rotulo="Observação (opcional)" value={observacao} onChangeText={setObservacao} placeholder="Ex.: troco, ponto de referência" multiline />
        </Cartao>

        <Cartao estilo={{ gap: 6 }}>
          <Linha rotulo={`${itens.length} ${itens.length === 1 ? "item" : "itens"}`} valor={reais(resumo.subtotal)} />
          {entrega ? <Linha rotulo="Entrega" valor={reais(resumo.taxa)} /> : null}
          <Linha rotulo="Total" valor={reais(resumo.total)} forte />
        </Cartao>

        <Botao titulo={`Fazer pedido · ${reais(resumo.total)}`} carregando={enviando} disabled={!itens.length || resumo.faltaParaMinimo > 0} onPress={finalizar} />
        {tentou && Object.keys(erros).length ? <Text style={{ color: cor.vermelho, textAlign: "center" }}>Confira os campos destacados.</Text> : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Linha({ rotulo, valor, forte }: { rotulo: string; valor: string; forte?: boolean }) {
  return (
    <View style={st.linha}>
      <Text style={{ color: forte ? cor.texto : cor.suave, fontWeight: forte ? "700" : "400" }}>{rotulo}</Text>
      <Text style={{ color: cor.texto, fontWeight: forte ? "800" : "500", fontSize: forte ? 18 : 15 }}>{valor}</Text>
    </View>
  );
}

const st = StyleSheet.create({ linha: { flexDirection: "row", justifyContent: "space-between" } });
