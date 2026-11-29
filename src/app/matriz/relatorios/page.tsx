import { exigirMatriz } from "@/lib/auth";
import { listarLojas, listarPedidos } from "@/lib/dados";
import { montarRelatorio, periodoDe } from "@/lib/relatorios";
import { PainelRelatorios, SeletorPeriodo } from "@/components/painel/relatorios";
import { Titulo } from "@/components/painel/ui";

export const metadata = { title: "Relatórios da rede" };

export default async function RelatoriosRede({ searchParams }: PageProps<"/matriz/relatorios">) {
  const periodo = periodoDe((await searchParams).periodo);
  await exigirMatriz();
  const [lojas, pedidos] = await Promise.all([listarLojas(), listarPedidos({ desdeDias: periodo, limite: 5000 })]);
  return (
    <div>
      <Titulo sub="Todas as filiais · vendas pagas, sem cancelados." acao={<SeletorPeriodo atual={periodo} base="/matriz/relatorios" />}>
        Relatórios da rede
      </Titulo>
      <PainelRelatorios r={montarRelatorio(pedidos, periodo, lojas)} periodo={periodo} arquivo={`rede-${periodo}d`} mostrarFiliais />
    </div>
  );
}
