import "@fontsource-variable/archivo/wdth.css";
import "@fontsource/sometype-mono/400.css";
import "@fontsource/sometype-mono/600.css";
import "./comercial.css";

/** Fontes e estilos próprios da página comercial (não afetam o resto do sistema). */
export default function LayoutComercial({ children }: LayoutProps<"/para-sua-adega">) {
  return <div className="comercial">{children}</div>;
}
