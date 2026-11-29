"use server";
import { headers } from "next/headers";

/** Para onde vão os pedidos de contato da página comercial. */
const DESTINO = process.env.CONTATO_EMAIL ?? "contato.mateusafonso@gmail.com";

export type ResultadoContato =
  | { ok: true; via: "email" }
  | { ok: true; via: "mailto"; mailto: string }
  | { ok: false; erro: string };

// limite simples por IP (memória da instância): 5 envios a cada 10 minutos
const tentativas = new Map<string, number[]>();

const limpar = (v: FormDataEntryValue | null, max: number) => String(v ?? "").replace(/[\r\n]+/g, " ").trim().slice(0, max);

/** Recebe o formulário de contato e envia por e-mail (Resend). Sem chave configurada, devolve um mailto pronto. */
export async function enviarContato(form: FormData): Promise<ResultadoContato> {
  // armadilha para robôs: campo escondido que pessoas não preenchem
  if (String(form.get("site") ?? "")) return { ok: true, via: "email" };

  const nome = limpar(form.get("nome"), 120);
  const email = limpar(form.get("email"), 160);
  const telefone = limpar(form.get("telefone"), 40);
  const empresa = limpar(form.get("empresa"), 120);
  const lojas = limpar(form.get("lojas"), 20);
  const plano = limpar(form.get("plano"), 40);
  const mensagem = String(form.get("mensagem") ?? "").trim().slice(0, 4000);

  if (nome.length < 2) return { ok: false, erro: "Informe seu nome." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return { ok: false, erro: "Informe um e-mail válido." };
  if (telefone.replace(/\D/g, "").length < 10) return { ok: false, erro: "Informe um telefone com DDD." };

  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  const agora = Date.now();
  const recentes = (tentativas.get(ip) ?? []).filter((t) => agora - t < 10 * 60_000);
  if (recentes.length >= 5) return { ok: false, erro: "Muitos envios seguidos. Tente de novo em alguns minutos." };
  tentativas.set(ip, [...recentes, agora]);

  const assunto = `Contato SuaAdega24hrs: ${empresa || nome}${plano ? ` (plano ${plano})` : ""}`;
  const corpo = [
    `Nome: ${nome}`,
    `E-mail: ${email}`,
    `Telefone/WhatsApp: ${telefone}`,
    `Empresa: ${empresa || "-"}`,
    `Quantidade de lojas: ${lojas || "-"}`,
    `Plano de interesse: ${plano || "-"}`,
    "",
    mensagem || "(sem mensagem)",
  ].join("\n");

  const chave = process.env.RESEND_API_KEY?.trim();
  if (!chave) {
    // sem serviço de e-mail configurado: abre o e-mail do próprio visitante já preenchido
    const mailto = `mailto:${DESTINO}?subject=${encodeURIComponent(assunto)}&body=${encodeURIComponent(corpo)}`;
    return { ok: true, via: "mailto", mailto };
  }

  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${chave}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.CONTATO_REMETENTE ?? "SuaAdega24hrs <onboarding@resend.dev>",
        to: [DESTINO],
        reply_to: email,
        subject: assunto,
        text: corpo,
      }),
    });
    if (!r.ok) return { ok: false, erro: "Não foi possível enviar agora. Tente novamente em instantes." };
    return { ok: true, via: "email" };
  } catch {
    return { ok: false, erro: "Não foi possível enviar agora. Tente novamente em instantes." };
  }
}
