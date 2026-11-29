"use client";
import { useState, useTransition } from "react";
import { CheckCircle2, Loader2, Send } from "lucide-react";
import { enviarContato } from "@/app/actions/contato";

const PLANOS = ["Loja", "Rede", "Rede+", "Ainda não sei"];

export function FormContato({ plano }: { plano: string }) {
  const [pendente, iniciar] = useTransition();
  const [erro, setErro] = useState<string | null>(null);
  const [enviado, setEnviado] = useState<null | "email" | "mailto">(null);
  const [mailto, setMailto] = useState("");

  function enviar(form: FormData) {
    setErro(null);
    iniciar(async () => {
      const r = await enviarContato(form);
      if (!r.ok) return setErro(r.erro);
      if (r.via === "mailto") setMailto(r.mailto);
      setEnviado(r.via);
    });
  }

  if (enviado)
    return (
      <div className="vidro flex flex-col items-center justify-center rounded-[2rem] p-10 text-center">
        <CheckCircle2 className="h-14 w-14 text-emerald-400" />
        <h2 className="mt-5 font-display text-3xl font-semibold">{enviado === "email" ? "Mensagem enviada!" : "Quase lá!"}</h2>
        <p className="mt-3 max-w-sm text-suave">
          {enviado === "email"
            ? "Recebemos seu contato e vamos responder no e-mail ou WhatsApp que você informou."
            : "Sua mensagem está pronta. Clique abaixo para abrir o seu e-mail e enviar."}
        </p>
        {enviado === "mailto" && (
          <a href={mailto} className="mt-6 inline-flex items-center gap-2 rounded-full bg-marca px-6 py-3 font-semibold text-black hover:bg-amber-300">
            <Send className="h-4 w-4" /> Abrir meu e-mail
          </a>
        )}
      </div>
    );

  const campo = "campo";
  return (
    <form
      // onSubmit em vez de action: assim o React não limpa os campos quando há erro de validação
      onSubmit={(e) => {
        e.preventDefault();
        enviar(new FormData(e.currentTarget));
      }}
      className="vidro space-y-4 rounded-[2rem] p-6 sm:p-8">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm">
          <span className="mb-1.5 block text-suave">Seu nome *</span>
          <input name="nome" required autoComplete="name" className={campo} />
        </label>
        <label className="block text-sm">
          <span className="mb-1.5 block text-suave">Nome da adega ou rede</span>
          <input name="empresa" autoComplete="organization" className={campo} />
        </label>
        <label className="block text-sm">
          <span className="mb-1.5 block text-suave">E-mail *</span>
          <input name="email" type="email" required autoComplete="email" className={campo} />
        </label>
        <label className="block text-sm">
          <span className="mb-1.5 block text-suave">Telefone / WhatsApp *</span>
          <input name="telefone" type="tel" required autoComplete="tel" placeholder="(31) 99999-9999" className={campo} />
        </label>
        <label className="block text-sm">
          <span className="mb-1.5 block text-suave">Quantas lojas?</span>
          <select name="lojas" className={campo} defaultValue="">
            <option value="">Selecione</option>
            <option>1</option>
            <option>2 a 5</option>
            <option>6 a 15</option>
            <option>Mais de 15</option>
          </select>
        </label>
        <label className="block text-sm">
          <span className="mb-1.5 block text-suave">Plano de interesse</span>
          <select name="plano" className={campo} defaultValue={PLANOS.includes(plano) ? plano : ""}>
            <option value="">Selecione</option>
            {PLANOS.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        </label>
      </div>
      <label className="block text-sm">
        <span className="mb-1.5 block text-suave">Mensagem</span>
        <textarea name="mensagem" rows={5} placeholder="Como funciona hoje a sua operação? O que você quer resolver?" className={`${campo} resize-y`} />
      </label>
      {/* armadilha para robôs (fica fora da tela) */}
      <input name="site" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px] h-0 w-0 opacity-0" />
      {erro && <p className="rounded-xl bg-rose-500/10 px-4 py-2.5 text-sm text-rose-300">{erro}</p>}
      <button
        disabled={pendente}
        className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-marca px-6 py-3.5 font-semibold text-black shadow-lg shadow-marca/25 hover:bg-amber-300 disabled:opacity-60"
      >
        {pendente ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        Enviar
      </button>
      <p className="text-center text-xs text-suave">Seus dados são usados só para responder este contato.</p>
    </form>
  );
}
