import type { Metadata, Viewport } from "next";
import { MolduraCelular } from "@/components/moldura-celular";
import { RegistrarSW } from "@/components/registrar-sw";
import { VoltarApresentacao } from "@/components/voltar-apresentacao";
import { VARIANTE } from "@/lib/supabase/config";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "SuaAdega24hrs", template: "%s · SuaAdega24hrs" },
  description: "Bebida gelada a qualquer hora: cervejas, destilados, vinhos, gelo e carvão com entrega rápida.",
  applicationName: "SuaAdega24hrs",
  appleWebApp: { capable: true, title: "SuaAdega24hrs", statusBarStyle: "black-translucent" },
  icons: { icon: "/icons/icon-192-v2.png", apple: "/icons/apple-touch-icon-v2.png" },
};

export const viewport: Viewport = {
  themeColor: "#0c0a09",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className="h-full antialiased" data-variante={VARIANTE} suppressHydrationWarning>
      {VARIANTE === "app" && (
        <head>
          {/* decide antes da pintura se mostra a moldura de celular (computador, fora de iframe) */}
          <script
            dangerouslySetInnerHTML={{
              __html: `if(window.self===window.top&&window.innerWidth>=768)document.documentElement.classList.add("moldura")`,
            }}
          />
        </head>
      )}
      <body className="min-h-full flex flex-col">
        <div className="conteudo-app flex min-h-full flex-1 flex-col">{children}</div>
        {VARIANTE === "app" && <MolduraCelular nome="SuaAdega24hrs" />}
        <VoltarApresentacao />
        <RegistrarSW />
      </body>
    </html>
  );
}
