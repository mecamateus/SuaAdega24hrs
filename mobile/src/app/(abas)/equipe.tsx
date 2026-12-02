import { useState } from "react";
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Cabecalho } from "@/componentes/cabecalho";
import { Botao, Campo, Carregando, Cartao } from "@/componentes/ui";
import { useLoja } from "@/contexto/loja";
import { ehMatriz, useSessao } from "@/contexto/sessao";
import { cor, espaco, fonte, raio } from "@/tema";

/** Área da equipe: login (JWT do Supabase Auth) e atalhos para pedidos, estoque, leitor de código e catálogo. */
export default function Equipe() {
  const { sessao, membro, pronto, sair } = useSessao();
  if (!pronto) return <Carregando />;
  return (
    <View style={{ flex: 1, backgroundColor: cor.fundo }}>
      <Cabecalho titulo="Equipe" mostrarFilial={false} />
      {sessao ? <Painel nome={membro?.nome ?? sessao.user.email ?? "Equipe"} papel={membro?.papel ?? null} matriz={ehMatriz(membro)} sair={sair} semVinculo={!membro} /> : <Login />}
    </View>
  );
}

function Login() {
  const { entrarComPerfil, entrarComEmail } = useSessao();
  const { filiais } = useLoja();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [carregando, setCarregando] = useState<string | null>(null);

  const tentar = async (chave: string, fn: () => Promise<void>) => {
    setCarregando(chave);
    try {
      await fn();
    } catch (e) {
      Alert.alert("Não foi possível entrar", (e as Error).message);
    } finally {
      setCarregando(null);
    }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: espaco.l, gap: espaco.l }} keyboardShouldPersistTaps="handled">
        <Text style={fonte.pequeno}>Acesso para funcionários da matriz e das filiais. Clientes não precisam de login.</Text>
        <Cartao estilo={{ gap: espaco.s }}>
          <Text style={fonte.subtitulo}>Apresentação</Text>
          <Text style={fonte.pequeno}>Escolha um perfil de demonstração para entrar com um toque.</Text>
          <Botao titulo="Admin da matriz" carregando={carregando === "matriz"} onPress={() => tentar("matriz", () => entrarComPerfil("matriz"))} estilo={{ marginTop: 6 }} />
          {filiais.map((f) => (
            <Botao
              key={f.id}
              titulo={`Admin — ${f.nome}`}
              variante="secundario"
              carregando={carregando === f.slug}
              onPress={() => tentar(f.slug, () => entrarComPerfil(`filial:${f.slug}`))}
            />
          ))}
        </Cartao>
        <Cartao estilo={{ gap: espaco.m }}>
          <Text style={fonte.subtitulo}>E-mail e senha</Text>
          <Campo rotulo="E-mail" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" textContentType="username" />
          <Campo rotulo="Senha" value={senha} onChangeText={setSenha} secureTextEntry autoComplete="password" textContentType="password" />
          <Botao titulo="Entrar" variante="secundario" carregando={carregando === "email"} disabled={!email || !senha} onPress={() => tentar("email", () => entrarComEmail(email, senha))} />
        </Cartao>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Painel({ nome, papel, matriz, sair, semVinculo }: { nome: string; papel: string | null; matriz: boolean; sair: () => Promise<void>; semVinculo: boolean }) {
  const atalhos = [
    { icone: "receipt-outline" as const, titulo: "Pedidos da filial", texto: "Confirmar, preparar, entregar ou cancelar", rota: "/equipe/pedidos" as const },
    { icone: "cube-outline" as const, titulo: "Estoque", texto: "Saldo, entrada, saída, perda e ajuste", rota: "/equipe/estoque" as const },
    { icone: "barcode-outline" as const, titulo: "Ler código de barras", texto: "Câmera do celular encontra o produto no estoque", rota: "/equipe/scanner" as const },
    ...(matriz ? [{ icone: "pricetags-outline" as const, titulo: "Catálogo da rede", texto: "Cadastrar, editar e desativar produtos", rota: "/equipe/produtos" as const }] : []),
  ];
  return (
    <ScrollView contentContainerStyle={{ padding: espaco.l, gap: espaco.s }}>
      <Cartao estilo={{ flexDirection: "row", alignItems: "center", gap: espaco.m }}>
        <View style={st.avatar}>
          <Text style={{ color: cor.sobreMarca, fontWeight: "800", fontSize: 18 }}>{nome.slice(0, 1).toUpperCase()}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: cor.texto, fontWeight: "700", fontSize: 16 }}>{nome}</Text>
          <Text style={fonte.pequeno}>{papel ? papel.replace("_", " ") : "sem vínculo com a empresa"}</Text>
        </View>
      </Cartao>
      {semVinculo ? <Text style={{ color: cor.vermelho }}>Este usuário não está cadastrado na equipe da empresa.</Text> : null}
      {!semVinculo &&
        atalhos.map((a) => (
          <Pressable key={a.rota} accessibilityRole="button" onPress={() => router.push(a.rota)} android_ripple={{ color: "rgba(255,255,255,0.08)" }} style={st.atalho}>
            <Ionicons name={a.icone} size={24} color={cor.marca} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: cor.texto, fontWeight: "600", fontSize: 16 }}>{a.titulo}</Text>
              <Text style={fonte.pequeno}>{a.texto}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={cor.apagado} />
          </Pressable>
        ))}
      <Botao titulo="Sair" variante="perigo" estilo={{ marginTop: espaco.l }} onPress={() => sair()} />
    </ScrollView>
  );
}

const st = StyleSheet.create({
  avatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: cor.marca, alignItems: "center", justifyContent: "center" },
  atalho: { flexDirection: "row", alignItems: "center", gap: espaco.m, backgroundColor: cor.superficie, borderRadius: raio.m, padding: espaco.l, borderWidth: StyleSheet.hairlineWidth, borderColor: cor.borda, overflow: "hidden" },
});
