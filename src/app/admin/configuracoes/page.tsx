import { exigirPainelFilial } from "@/lib/auth";
import { listarLojas } from "@/lib/dados";
import { FormLoja } from "@/components/painel/form-loja";
import { Painel, Titulo } from "@/components/painel/ui";

export const metadata = { title: "Configurações da filial" };

export default async function ConfiguracoesFilial() {
  const { loja } = await exigirPainelFilial(await listarLojas(), "/admin/configuracoes");
  return (
    <div className="max-w-3xl space-y-6">
      <Titulo sub="O WhatsApp recebe os pedidos pagos; a chave Pix gera o código de pagamento da loja online">Configurações da filial</Titulo>
      <Painel>
        <FormLoja loja={loja} />
      </Painel>
    </div>
  );
}
