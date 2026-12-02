import "react-native-url-polyfill/auto";
import { createClient } from "@supabase/supabase-js";
import { AppState, Platform } from "react-native";
import { armazenamentoSeguro } from "./armazenamento-seguro";
import { SUPABASE_CHAVE, SUPABASE_URL } from "./config";

/** Cliente da API REST do Supabase (PostgREST + Auth). A sessão fica no cofre seguro do aparelho. */
export const supabase = createClient(SUPABASE_URL, SUPABASE_CHAVE, {
  auth: {
    storage: Platform.OS === "web" ? undefined : armazenamentoSeguro,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// Renova o token só com o app em primeiro plano (padrão recomendado para apps móveis).
if (Platform.OS !== "web") {
  AppState.addEventListener("change", (estado) => {
    if (estado === "active") supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}
