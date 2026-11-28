import { Activity, Boxes, ClipboardList, LayoutDashboard, Store, Truck, Warehouse } from "lucide-react";
import { CascaPainel } from "@/components/painel/casca";
import { SinoAlertas } from "@/components/painel/alertas";
import { listarAlertas, vistoEm } from "@/lib/alertas";
import { exigirMatriz } from "@/lib/auth";
import { listarSolicitacoes } from "@/lib/dados";

export const dynamic = "force-dynamic";

export default async function MatrizLayout({ children }: LayoutProps<"/matriz">) {
  const sessao = await exigirMatriz();
  const [solicitacoes, alertas, visto] = await Promise.all([listarSolicitacoes(), listarAlertas(null, sessao.autor), vistoEm("matriz")]);
  const pendentes = solicitacoes.filter((s) => s.status === "pendente").length;
  const menu = [
    { href: "/matriz", rotulo: "Visão geral", icone: <LayoutDashboard /> },
    { href: "/matriz/filiais", rotulo: "Filiais", icone: <Store /> },
    { href: "/matriz/atividade", rotulo: "Atividade das filiais", icone: <Activity /> },
    { href: "/matriz/reposicao", rotulo: "Reposição", icone: <Truck />, contador: pendentes },
    { href: "/matriz/estoque", rotulo: "Estoque", icone: <Warehouse /> },
    { href: "/matriz/pedidos", rotulo: "Pedidos", icone: <ClipboardList /> },
    { href: "/admin", rotulo: "Entrar numa filial", icone: <Boxes /> },
  ];
  return (
    <CascaPainel
      titulo="Matriz"
      subtitulo="Todas as filiais"
      usuario={sessao.nome}
      menu={menu}
      alertas={<SinoAlertas alertas={alertas} visto={visto} escopo="matriz" mostrarLoja />}
      aviso={sessao.demo ? <p className="rounded-xl bg-marca/10 p-2.5 text-xs text-marca">Demonstração: os dados reiniciam quando o servidor reinicia.</p> : null}
    >
      {children}
    </CascaPainel>
  );
}
