"use client";
import { createBrowserClient } from "@supabase/ssr";
import { SUPABASE_ANON_KEY, SUPABASE_URL, supabaseConfigurado } from "./config";

let cliente: ReturnType<typeof createBrowserClient> | null = null;

/** Cliente Supabase no navegador (tempo real, login). null em modo demo. */
export function supabaseNavegador() {
  if (!supabaseConfigurado()) return null;
  cliente ??= createBrowserClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  return cliente;
}
