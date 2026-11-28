import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "SuaAdega24hrs",
    short_name: "Adega24h",
    description: "Peça bebidas geladas a qualquer hora.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#0c0a09",
    theme_color: "#0c0a09",
    lang: "pt-BR",
    categories: ["food", "shopping"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "PDV / Caixa", url: "/pdv", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Entregador", url: "/entregador", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
