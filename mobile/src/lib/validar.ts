import { somenteDigitos } from "./formatar";

/** Validação do checkout (testada em tests/validar.test.ts). Devolve o erro de cada campo ou null. */
export interface DadosCheckout {
  nome: string;
  telefone: string;
  entrega: boolean;
  logradouro: string;
  numero: string;
  bairro: string;
}

export function validarCheckout(d: DadosCheckout): Partial<Record<keyof DadosCheckout, string>> {
  const erros: Partial<Record<keyof DadosCheckout, string>> = {};
  if (d.nome.trim().length < 2) erros.nome = "Informe seu nome.";
  const tel = somenteDigitos(d.telefone);
  if (tel.length < 10 || tel.length > 11) erros.telefone = "WhatsApp com DDD, ex.: (31) 99999-9999.";
  if (d.entrega) {
    if (!d.logradouro.trim()) erros.logradouro = "Informe a rua.";
    if (!d.numero.trim()) erros.numero = "Número?";
    if (!d.bairro.trim()) erros.bairro = "Informe o bairro.";
  }
  return erros;
}
