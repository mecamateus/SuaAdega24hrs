import { Activity, Boxes, ClipboardList, LayoutDashboard, Store, Truck, Warehouse } from "lucide-react";
import { CascaPainel } from "@/components/painel/casca";
import { exigirMatriz } from "@/lib/auth";
import { listarSolicitacoes } from "@/lib/dados";

export const dynamic = "force-dynamic";

export default async function MatrizLayout({ children }: LayoutProps<"/matriz">) {
  const sessao = await exigirMatriz();
  const pendentes = (await listarSolicitacoes()).filter((s) => s.status === "pendente").length;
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
      aviso={sessao.demo ? <p className="rounded-xl bg-marca/10 p-2.5 text-xs text-marca">Demonstração: os dados reiniciam quando o servidor reinicia.</p> : null}
    >
      {children}
    </CascaPainel>
  );
}
