import { createClient } from "@supabase/supabase-js";
import type { Database } from "../../types/database.generated";

const mppOrigin = "https://rovvkmykqqbihfaimdlf.supabase.co";
const localOrigin = "http://127.0.0.1:54321";

export function validateRealConfig(url: string | undefined, key: string | undefined) {
  if (!url || !key) throw new Error("Configure a URL e a chave publicável da MPP.");
  const origin = url.replace(/\/$/, "");
  if (origin !== localOrigin && origin !== mppOrigin) throw new Error("Endereço Supabase não autorizado para MPP.");
  // Publishable key, not an administrative key. Legacy anon only on local stack.
  let localAnon = false;
  if (origin === localOrigin && key.split(".").length === 3) {
    try {
      const part = key.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
      localAnon = JSON.parse(atob(part)).role === "anon";
    } catch { /* reject malformed keys */ }
  }
  if (!/^sb_publishable_[A-Za-z0-9_-]+$/.test(key) && !localAnon) throw new Error("Use apenas a chave publicável da MPP (anon local legado é aceito).");
  return { origin, key };
}

export function createMppClient() {
  if (!__MPP_REAL__) throw new Error("Cliente real desativado na demonstração.");
  const { origin, key } = validateRealConfig(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY);
  // Session lives in memory only. Reload/navigation outside this portal ends
  // local use; no academic data, auth token or password in localStorage.
  return createClient<Database>(origin, key, {
    auth: { persistSession: false, autoRefreshToken: true, detectSessionInUrl: false },
  });
}
export type MppClient = ReturnType<typeof createMppClient>;
