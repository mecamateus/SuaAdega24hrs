import { useState } from "react";
import { ScrollView } from "react-native";
import { Chip } from "./ui";
import { useLoja } from "@/contexto/loja";
import { useSessao } from "@/contexto/sessao";
import { espaco } from "@/tema";

/** Admin de filial trabalha na própria filial; a matriz escolhe qual filial quer ver. */
export function useLojaEquipe() {
  const { membro } = useSessao();
  const { filiais } = useLoja();
  const [escolhida, setEscolhida] = useState<string | null>(null);
  const fixa = !!membro?.loja_id;
  const lojaId = fixa ? membro!.loja_id! : (escolhida ?? filiais[0]?.id ?? null);
  return { lojaId, fixa, setLojaId: setEscolhida, filiais };
}

export function SeletorLojaEquipe({ lojaId, setLojaId }: { lojaId: string | null; setLojaId: (id: string) => void }) {
  const { filiais } = useLoja();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: espaco.s, paddingHorizontal: espaco.l, paddingVertical: espaco.s }} style={{ flexGrow: 0 }}>
      {filiais.map((f) => (
        <Chip key={f.id} texto={f.nome.replace("Filial ", "")} ativo={f.id === lojaId} onPress={() => setLojaId(f.id)} />
      ))}
    </ScrollView>
  );
}
