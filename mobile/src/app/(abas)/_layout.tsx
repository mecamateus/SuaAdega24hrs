import { NativeTabs } from "expo-router/native-tabs";
import { useCarrinho } from "@/contexto/carrinho";
import { cor } from "@/tema";

/**
 * Abas NATIVAS de cada sistema: UITabBar no iOS (com SF Symbols) e a barra de navegação inferior
 * do Material 3 no Android (com Material Symbols e indicador do item ativo).
 */
export default function Abas() {
  const { quantidade } = useCarrinho();
  return (
    <NativeTabs
      backgroundColor={cor.fundo}
      tintColor={cor.marca}
      iconColor={{ default: cor.suave, selected: cor.marca }}
      indicatorColor="rgba(251,191,36,0.18)"
      badgeBackgroundColor={cor.marca}
      // Android: todos os rótulos sempre visíveis (Material 3 "labeled"), mais claro para quem usa pouco o app
      labelVisibilityMode="labeled"
      labelStyle={{ default: { color: cor.suave }, selected: { color: cor.marca } }}
    >
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>Loja</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: "house", selected: "house.fill" }} md="storefront" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="buscar">
        <NativeTabs.Trigger.Label>Buscar</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="magnifyingglass" md="search" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="carrinho">
        <NativeTabs.Trigger.Label>Carrinho</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: "cart", selected: "cart.fill" }} md="shopping_cart" />
        {quantidade > 0 ? <NativeTabs.Trigger.Badge>{String(quantidade)}</NativeTabs.Trigger.Badge> : null}
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="pedidos">
        <NativeTabs.Trigger.Label>Pedidos</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: "bag", selected: "bag.fill" }} md="receipt_long" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="equipe">
        <NativeTabs.Trigger.Label>Equipe</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: "person.badge.key", selected: "person.badge.key.fill" }} md="badge" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
