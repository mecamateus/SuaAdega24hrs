import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Imagem Docker: servidor Node enxuto (.next/standalone). O Vercel ignora esta opção.
  output: process.env.BUILD_STANDALONE === "1" ? "standalone" : undefined,
  // Tudo aqui depende de estoque/sessão em tempo real, então as rotas são dinâmicas.
  // Cache Components fica desligado até termos páginas que se beneficiem de "use cache".
  cacheComponents: false,
  // nota fiscal anexada na compra local (fotos são reduzidas no navegador; PDF até 4 MB)
  experimental: { serverActions: { bodySizeLimit: "4.5mb" } },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "*.supabase.co", pathname: "/storage/v1/object/public/**" },
      // fotos de referência do catálogo demo (Open Food Facts, CC BY-SA)
      { protocol: "https", hostname: "images.openfoodfacts.org", pathname: "/images/products/**" },
      { protocol: "https", hostname: "upload.wikimedia.org", pathname: "/wikipedia/commons/**" },
    ],
  },
  // app mobile (versão web do Expo, em public/app-movel): rotas internas caem no index.html do app
  async rewrites() {
    return { beforeFiles: [], afterFiles: [], fallback: [{ source: "/app-movel/:caminho*", destination: "/app-movel/index.html" }] };
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
