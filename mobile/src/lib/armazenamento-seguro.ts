import * as SecureStore from "expo-secure-store";

/**
 * Armazenamento da sessão no cofre do sistema (Keychain no iOS, Keystore no Android).
 * O SecureStore guarda até ~2 KB por chave e a sessão do Supabase (JWT + refresh) passa disso,
 * então o valor é dividido em pedaços: chave__n = quantidade, chave__0..n-1 = partes.
 */
const TAMANHO = 1800;
const limpa = (k: string) => k.replace(/[^A-Za-z0-9._-]/g, "_");

export const armazenamentoSeguro = {
  async getItem(chave: string): Promise<string | null> {
    const k = limpa(chave);
    const n = Number(await SecureStore.getItemAsync(`${k}__n`));
    if (!n) return null;
    const partes = await Promise.all(Array.from({ length: n }, (_, i) => SecureStore.getItemAsync(`${k}__${i}`)));
    return partes.some((p) => p == null) ? null : partes.join("");
  },
  async setItem(chave: string, valor: string): Promise<void> {
    const k = limpa(chave);
    await armazenamentoSeguro.removeItem(chave);
    const partes: string[] = [];
    for (let i = 0; i < valor.length; i += TAMANHO) partes.push(valor.slice(i, i + TAMANHO));
    if (!partes.length) partes.push("");
    await Promise.all(partes.map((p, i) => SecureStore.setItemAsync(`${k}__${i}`, p)));
    await SecureStore.setItemAsync(`${k}__n`, String(partes.length));
  },
  async removeItem(chave: string): Promise<void> {
    const k = limpa(chave);
    const n = Number(await SecureStore.getItemAsync(`${k}__n`));
    await Promise.all(Array.from({ length: n || 0 }, (_, i) => SecureStore.deleteItemAsync(`${k}__${i}`)));
    await SecureStore.deleteItemAsync(`${k}__n`);
  },
};
