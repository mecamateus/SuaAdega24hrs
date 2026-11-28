import { exigirEquipe } from "@/lib/auth";
import { reais } from "@/lib/formatar";
import { supabaseServidor } from "@/lib/supabase/server";
import { BotaoEntrega, ToggleDisponivel } from "./acoes";

export const metadata = { title: "Entregador" };
export const dynamic = "force-dynamic";

interface PedidoEntrega {
  id: string;
  numero: number;
  status: "pronto" | "em_rota";
  cliente_nome: string | null;
  cliente_telefone: string | null;
  endereco_entrega: Record<string, string> | null;
  forma_pagamento: string;
  troco_para: number | null;
  total: number;
  entregador_id: string | null;
}

/** Módulo opcional: entregadores próprios da adega. Sem rastreamento por GPS (decisão de segurança do projeto). */
export default async function EntregadorPage() {
  const s = await exigirEquipe(["entregador", "dono", "gerente"], "/entregador");
  const sb = await supabaseServidor();

  let eu: { id: string; nome: string; disponivel: boolean } | null = null;
  let pedidos: PedidoEntrega[] = [];
  if (sb && s.userId) {
    const { data } = await sb.from("entregadores").select("id, nome, disponivel").eq("user_id", s.userId).maybeSingle();
    eu = data;
    const r = await sb
      .from("pedidos")
      .select("id, numero, status, cliente_nome, cliente_telefone, endereco_entrega, forma_pagamento, troco_para, total, entregador_id")
      .eq("tipo_entrega", "entrega")
      .in("status", ["pronto", "em_rota"])
      .order("created_at");
    pedidos = ((r.data as PedidoEntrega[]) ?? []).filter((p) => p.status === "pronto" || p.entregador_id === eu?.id);
  }

  return (
    <main className="mx-auto w-full max-w-md p-4">
      <header className="mb-4 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">Olá, {eu?.nome ?? s.nome}</h1>
          <p className="text-xs text-suave">Entregas da loja</p>
        </div>
        {eu && <ToggleDisponivel disponivel={eu.disponivel} />}
      </header>

      {s.demo && <p className="rounded-xl bg-marca/10 p-3 text-sm text-marca">Modo demonstração: conecte o Supabase e cadastre um entregador para usar esta tela.</p>}
      {!s.demo && !eu && <p className="text-sm text-suave">Seu usuário ainda não está cadastrado como entregador. Fale com o gerente.</p>}
      {eu && !eu.disponivel && <p className="text-sm text-suave">Fique disponível para ver as entregas prontas.</p>}

      {eu?.disponivel && (
        <div className="space-y-3">
          {pedidos.length === 0 && <p className="py-10 text-center text-sm text-suave">Nenhuma entrega pronta agora.</p>}
          {pedidos.map((p) => {
            const e = p.endereco_entrega ?? {};
            return (
              <article key={p.id} className="rounded-2xl border border-borda bg-superficie p-4 text-sm">
                <div className="flex justify-between">
                  <span className="text-lg font-black">#{p.numero}</span>
                  <span className="font-bold text-marca">{reais(Number(p.total))}</span>
                </div>
                <p className="mt-2">
                  {e.logradouro}, {e.numero} {e.complemento && `— ${e.complemento}`}
                </p>
                <p className="text-suave">
                  {e.bairro} {e.referencia && `· ${e.referencia}`}
                </p>
                <p className="mt-2 text-xs text-suave">
                  {p.cliente_nome} · {p.cliente_telefone} · {p.forma_pagamento.toUpperCase()}
                  {p.troco_para ? ` · levar troco p/ ${reais(Number(p.troco_para))}` : ""}
                </p>
                <div className="mt-3 flex gap-2">
                  <a
                    className="flex-1 rounded-full border border-borda py-2.5 text-center"
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${e.logradouro} ${e.numero} ${e.bairro}`)}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Abrir no mapa
                  </a>
                  <BotaoEntrega id={p.id} acao={p.status === "pronto" ? "aceitar" : "concluir"} />
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
