import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
import { readSupabaseConfig } from "./config";

/**
 * Cliente sin sesión (como un visitante anónimo) para leer el catálogo público.
 * No usa cookies, así que sus lecturas se pueden guardar en caché y compartir.
 * Devuelve null si Supabase no está configurado.
 */
export function createPublicClient() {
  const config = readSupabaseConfig();
  if (!config) return null;
  return createClient<Database>(config.url, config.publishableKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}
