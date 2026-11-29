import { BadgePercent, ChartColumn, Users, Boxes, Building2, ClipboardList, ExternalLink, LayoutDashboard, Monitor, Receipt, Settings, Truck } from "lucide-react";
import { escolherLojaPainel } from "@/app/actions/sessao";
import { CascaPainel } from "@/components/painel/casca";
import { SinoAlertas } from "@/components/painel/alertas";
import { listarAlertas, vistoEm } from "@/lib/alertas";
import { exigirPainelFilial } from "@/lib/auth";
import { listarLojas, listarPedidos, listarSolicitacoes } from "@/lib/dados";
import { modoApresentacao } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const lojas = await listarLojas();
  const { sessao, loja } = await exigirPainelFilial(lojas);
  const escopo = `loja-${loja.slug}`;
  const [pedidos, solicitacoes, alertas, visto] = await Promise.all([
    listarPedidos({ lojaId: loja.id, abertos: true }),
    listarSolicitacoes({ lojaId: loja.id }),
    listarAlertas(loja.id, sessao.autor),
    vistoEm(escopo, sessao.autor),
  ]);
  const filiais = lojas.filter((l) => l.tipo === "filial");

  const menu = [
    { href: "/admin", rotulo: "Visão geral", icone: <LayoutDashboard /> },
    { href: "/admin/relatorios", rotulo: "Relatórios", icone: <ChartColumn /> },
    { href: "/admin/pedidos", rotulo: "Pedidos", icone: <ClipboardList />, contador: pedidos.filter((p) => p.status_pagamento !== "aguardando").length },
    { href: "/admin/estoque", rotulo: "Estoque", icone: <Boxes /> },
    { href: "/admin/compras", rotulo: "Compras locais", icone: <Receipt /> },
    { href: "/admin/promocoes", rotulo: "Promoções", icone: <BadgePercent /> },
    { href: "/admin/reposicao", rotulo: "Reposição da matriz", icone: <Truck />, contador: solicitacoes.filter((s) => s.status === "enviada").length },
    { href: "/admin/equipe", rotulo: "Equipe", icone: <Users /> },
    { href: "/admin/configuracoes", rotulo: "Configurações", icone: <Settings /> },
    { href: "/pdv", rotulo: "Caixa (PDV)", icone: <Monitor /> },
    { href: `/f/${loja.slug}`, rotulo: "Loja online", icone: <ExternalLink />, externo: true },
    ...(sessao.matriz ? [{ href: "/matriz", rotulo: "Painel da matriz", icone: <Building2 /> }] : []),
  ];

  const seletor = sessao.matriz ? (
    <div className="flex gap-1 overflow-x-auto rounded-xl bg-white/[0.04] p-1 lg:flex-col">
      {filiais.map((f) => (
        <form key={f.id} action={escolherLojaPainel.bind(null, f.slug, "/admin")} className="contents">
          <button className={`whitespace-nowrap rounded-lg px-2.5 py-1.5 text-left text-xs transition ${f.id === loja.id ? "bg-white/10 font-semibold text-white" : "text-suave hover:text-white"}`}>
            {f.nome.replace("Filial ", "")}
          </button>
        </form>
      ))}
    </div>
  ) : null;

  return (
    <CascaPainel
      titulo={loja.nome}
      subtitulo={sessao.matriz ? "Gerenciando como matriz" : "Painel da filial"}
      usuario={sessao.nome}
      menu={menu}
      topo={seletor}
      alertas={<SinoAlertas key={escopo} alertas={alertas} visto={visto} escopo={escopo} mostrarLoja={false} />}
      aviso={
        sessao.demo || modoApresentacao() ? (
          <p className="rounded-xl bg-marca/10 p-2.5 text-xs text-marca">{sessao.demo ? "Demonstração: os dados ficam na memória do servidor." : "Ambiente de apresentação."}</p>
        ) : null
      }
    >
      {children}
    </CascaPainel>
  );
}
