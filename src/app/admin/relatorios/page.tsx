import { exigirPainelFilial } from "@/lib/auth";
import { listarLojas, listarPedidos } from "@/lib/dados";
import { montarRelatorio, periodoDe } from "@/lib/relatorios";
import { PainelRelatorios, SeletorPeriodo } from "@/components/painel/relatorios";
import { Titulo } from "@/components/painel/ui";

export const metadata = { title: "Relatórios da filial" };

export default async function RelatoriosFilial({ searchParams }: PageProps<"/admin/relatorios">) {
  const periodo = periodoDe((await searchParams).periodo);
  const lojas = await listarLojas();
  const { loja } = await exigirPainelFilial(lojas, "/admin/relatorios");
  const pedidos = await listarPedidos({ lojaId: loja.id, desdeDias: periodo, limite: 5000 });
  return (
    <div>
      <Titulo sub={`${loja.nome} · vendas pagas, sem cancelados.`} acao={<SeletorPeriodo atual={periodo} base="/admin/relatorios" />}>
        Relatórios
      </Titulo>
      <PainelRelatorios r={montarRelatorio(pedidos, periodo)} periodo={periodo} arquivo={`${loja.slug}-${periodo}d`} />
    </div>
  );
}
