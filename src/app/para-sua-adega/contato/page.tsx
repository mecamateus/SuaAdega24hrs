import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { FormContato } from "./form";

export const metadata: Metadata = {
  title: "Contato — SuaAdega24hrs",
  description: "Fale com a gente sobre o sistema para a sua rede de adegas 24h.",
};

export default async function Contato({ searchParams }: PageProps<"/para-sua-adega/contato">) {
  const plano = (await searchParams).plano;
  return (
    <main className="relative min-h-dvh overflow-hidden">
      <div className="ambiente" aria-hidden>
        <span />
      </div>
      <div className="relative mx-auto grid max-w-6xl gap-12 px-6 py-10 lg:grid-cols-[1fr_1.1fr] lg:py-16">
        <div>
          <Link href="/para-sua-adega" className="inline-flex items-center gap-2 text-sm text-suave hover:text-white">
            <ArrowLeft className="h-4 w-4" /> Voltar
          </Link>
          <div className="mt-10 flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/icons/logo-24h.svg" alt="" className="h-10 w-10 rounded-xl" />
            <span className="font-display text-lg font-semibold">SuaAdega24hrs</span>
          </div>
          <h1 className="mt-8 font-display text-5xl font-semibold leading-[1.02] tracking-tight sm:text-6xl">
            Vamos colocar sua adega <span className="text-marca">no ar 24h.</span>
          </h1>
          <p className="mt-6 max-w-md text-lg text-suave">
            Conte um pouco da sua operação. A gente responde com uma proposta do tamanho da sua rede e uma demonstração guiada.
          </p>
          <ul className="mt-8 space-y-3 text-sm text-white/80">
            <li>• Resposta em até 1 dia útil</li>
            <li>• Demonstração com a sua realidade: lojas, produtos e equipe</li>
            <li>• Sem compromisso</li>
          </ul>
        </div>
        <FormContato plano={typeof plano === "string" ? plano : ""} />
      </div>
    </main>
  );
}
