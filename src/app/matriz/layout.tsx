import { BadgePercent, ChartColumn, Activity, Package, Users, Boxes, ClipboardList, LayoutDashboard, Store, Truck, Warehouse } from "lucide-react";
import { CascaPainel } from "@/components/painel/casca";
import { SinoAlertas } from "@/components/painel/alertas";
import { listarAlertas, vistoEm } from "@/lib/alertas";
import { exigirMatriz } from "@/lib/auth";
import { listarSolicitacoes } from "@/lib/dados";
import { recriarDadosExemplo } from "@/app/actions/sessao";
import { modoApresentacao } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function MatrizLayout({ children }: LayoutProps<"/matriz">) {
  const sessao = await exigirMatriz();
  const [solicitacoes, alertas, visto] = await Promise.all([listarSolicitacoes(), listarAlertas(null, sessao.autor), vistoEm("matriz", sessao.autor)]);
  const pendentes = solicitacoes.filter((s) => s.status === "pendente").length;
  const menu = [
    { href: "/matriz", rotulo: "Visão geral", icone: <LayoutDashboard /> },
    { href: "/matriz/relatorios", rotulo: "Relatórios", icone: <ChartColumn /> },
    { href: "/matriz/filiais", rotulo: "Filiais", icone: <Store /> },
    { href: "/matriz/atividade", rotulo: "Atividade das filiais", icone: <Activity /> },
    { href: "/matriz/reposicao", rotulo: "Reposição", icone: <Truck />, contador: pendentes },
    { href: "/matriz/produtos", rotulo: "Catálogo", icone: <Package /> },
    { href: "/matriz/estoque", rotulo: "Estoque", icone: <Warehouse /> },
    { href: "/matriz/promocoes", rotulo: "Promoções", icone: <BadgePercent /> },
    { href: "/matriz/pedidos", rotulo: "Pedidos", icone: <ClipboardList /> },
    { href: "/matriz/equipe", rotulo: "Equipe", icone: <Users /> },
    { href: "/admin", rotulo: "Entrar numa filial", icone: <Boxes /> },
  ];
  return (
    <CascaPainel
      titulo="Matriz"
      subtitulo="Todas as filiais"
      usuario={sessao.nome}
      menu={menu}
      alertas={<SinoAlertas alertas={alertas} visto={visto} escopo="matriz" mostrarLoja />}
      aviso={
        sessao.demo || modoApresentacao() ? (
          <div className="space-y-2 rounded-xl bg-marca/10 p-2.5 text-xs text-marca">
            <p>{sessao.demo ? "Demonstração: os dados ficam na memória do servidor." : "Ambiente de apresentação."}</p>
            <form action={recriarDadosExemplo}>
              <button className="w-full rounded-lg border border-marca/40 py-1.5 font-medium hover:bg-marca/10">Recriar dados de exemplo</button>
            </form>
          </div>
        ) : null
      }
    >
      {children}
    </CascaPainel>
  );
}
