import { escolherLojaPainel } from "@/app/actions/sessao";
import { exigirMatriz } from "@/lib/auth";
import { listarLojas } from "@/lib/dados";
import { reais } from "@/lib/formatar";
import { AlternarFilial } from "@/components/painel/alternar-filial";
import { FormLoja } from "@/components/painel/form-loja";
import { Painel, Titulo } from "@/components/painel/ui";

export const metadata = { title: "Filiais" };

export default async function FiliaisPage() {
  await exigirMatriz();
  const lojas = await listarLojas();
  const matriz = lojas.find((l) => l.tipo === "matriz");
  const filiais = lojas.filter((l) => l.tipo === "filial");

  return (
    <div className="space-y-6">
      <Titulo sub="Cada filial tem estoque próprio, loja online própria e WhatsApp próprio">Filiais</Titulo>

      {matriz && (
        <div className="vidro-leve rounded-2xl p-4 text-sm">
          <span className="font-medium">{matriz.nome}</span>
          <span className="text-suave">
            {" "}
            · {matriz.endereco.logradouro}, {matriz.endereco.numero} — {matriz.endereco.bairro} · abastece as filiais
          </span>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
        {filiais.map((l) => (
          <article key={l.id} className={`vidro rounded-3xl p-5 ${l.ativo ? "" : "opacity-60"}`}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-semibold">{l.nome}</h2>
                <p className="text-xs text-suave">
                  {l.endereco.logradouro}, {l.endereco.numero} — {l.endereco.bairro}, {l.endereco.cidade}
                </p>
              </div>
              <AlternarFilial id={l.id} ativo={l.ativo} />
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-2 text-sm">
              <div className="vidro-leve rounded-xl p-2.5">
                <dt className="text-xs text-suave">Loja online</dt>
                <dd>
                  <a href={`/f/${l.slug}`} target="_blank" className="text-marca hover:underline">
                    /f/{l.slug}
                  </a>
                </dd>
              </div>
              <div className="vidro-leve rounded-xl p-2.5">
                <dt className="text-xs text-suave">WhatsApp</dt>
                <dd className="truncate">{l.whatsapp ?? "—"}</dd>
              </div>
              <div className="vidro-leve rounded-xl p-2.5">
                <dt className="text-xs text-suave">Entrega · mínimo</dt>
                <dd>
                  {reais(l.taxa_entrega)} · {reais(l.pedido_minimo)}
                </dd>
              </div>
              <div className="vidro-leve rounded-xl p-2.5">
                <dt className="text-xs text-suave">Chave Pix</dt>
                <dd className="truncate">{l.chave_pix ?? "—"}</dd>
              </div>
            </dl>
            <form action={escolherLojaPainel.bind(null, l.slug, "/admin")} className="mt-4">
              <button className="w-full rounded-full border border-white/10 py-2 text-sm hover:bg-white/[0.06]">Abrir painel da filial</button>
            </form>
          </article>
        ))}
      </div>

      <Painel titulo="Cadastrar nova filial">
        <p className="mb-4 text-sm text-suave">A filial nasce com estoque zerado. Abasteça pelo envio de reposição ou pelo lançamento manual no painel dela.</p>
        <FormLoja />
      </Painel>
    </div>
  );
}
