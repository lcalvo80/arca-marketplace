import "server-only";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
import { readSupabaseConfig } from "./config";

/**
 * Cliente de servidor con la clave secreta (`SUPABASE_SECRET_KEY`): se salta RLS.
 * Solo para el webhook de Stripe y las acciones de pago, que llaman a funciones
 * reservadas al servidor. Nunca se usa en el navegador. Devuelve null si falta la clave.
 */
export function createAdminClient() {
  const config = readSupabaseConfig();
  const secretKey = process.env.SUPABASE_SECRET_KEY?.trim();
  if (!config || !secretKey) return null;
  return createSupabaseClient<Database>(config.url, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export type AdminClient = NonNullable<ReturnType<typeof createAdminClient>>;
