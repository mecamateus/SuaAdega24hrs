import type { Metadata, Viewport } from "next";
import { RegistrarSW } from "@/components/registrar-sw";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "SuaAdega24hrs", template: "%s · SuaAdega24hrs" },
  description: "Bebida gelada a qualquer hora: cervejas, destilados, vinhos, gelo e carvão com entrega rápida.",
  applicationName: "SuaAdega24hrs",
  appleWebApp: { capable: true, title: "SuaAdega24hrs", statusBarStyle: "black-translucent" },
  icons: { icon: "/icons/icon-192.png", apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  themeColor: "#0c0a09",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        {children}
        <RegistrarSW />
      </body>
    </html>
  );
}
