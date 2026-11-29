import type { Metadata } from "next";
import { Marketing } from "./marketing";

export const metadata: Metadata = {
  title: "SuaAdega24hrs — o sistema da sua rede de adegas",
  description: "Loja online para cada filial, Pix na hora, estoque que não erra e a matriz enxergando tudo. Gestão e vendas para redes de adegas 24h.",
};

export default function ParaSuaAdega() {
  return <Marketing />;
}
