import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Tudo aqui depende de estoque/sessão em tempo real, então as rotas são dinâmicas.
  // Cache Components fica desligado até termos páginas que se beneficiem de "use cache".
  cacheComponents: false,
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "*.supabase.co", pathname: "/storage/v1/object/public/**" },
      // fotos de referência do catálogo demo (Open Food Facts, CC BY-SA)
      { protocol: "https", hostname: "images.openfoodfacts.org", pathname: "/images/products/**" },
      { protocol: "https", hostname: "upload.wikimedia.org", pathname: "/wikipedia/commons/**" },
    ],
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
