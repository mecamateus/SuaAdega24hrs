import AsyncStorage from "@react-native-async-storage/async-storage";

/** O cliente não tem login: os pedidos feitos neste aparelho ficam guardados localmente (só id e número). */
export interface PedidoLocal {
  id: string;
  numero: number;
  total: number;
  filial: string;
  criado_em: string;
}
const CHAVE = "sa24:meus-pedidos";

export async function meusPedidos(): Promise<PedidoLocal[]> {
  const v = await AsyncStorage.getItem(CHAVE).catch(() => null);
  return v ? (JSON.parse(v) as PedidoLocal[]) : [];
}

export async function guardarPedido(p: PedidoLocal) {
  const lista = [p, ...(await meusPedidos()).filter((x) => x.id !== p.id)].slice(0, 30);
  await AsyncStorage.setItem(CHAVE, JSON.stringify(lista));
}
