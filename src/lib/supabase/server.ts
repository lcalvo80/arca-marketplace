import "server-only";
import { createServerClient } from "@supabase/ssr";
import { io } from "next/cache";
import { cookies } from "next/headers";
import type { Database } from "./database.types";
import { readSupabaseConfig } from "./config";

/**
 * Cliente de Supabase para Server Components, Server Actions y Route Handlers.
 * Actúa con la sesión del usuario (RLS aplica). Devuelve null si Supabase no está configurado.
 */
export async function createClient() {
  const config = readSupabaseConfig();
  if (!config) return null;
  const cookieStore = await cookies();
  // supabase-js lee Date.now() al cargar la sesión: que ocurra en la petición, no en el prerender.
  await io();

  return createServerClient<Database>(config.url, config.publishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // En un Server Component no se pueden escribir cookies; el proxy ya refresca la sesión.
        }
      },
    },
  });
}

/**
 * Igual que createClient, pero nunca escribe cookies. Para respuestas que no
 * deben tocar la sesión (p. ej. la vista previa aislada de un borrador).
 */
export async function createReadOnlyClient() {
  const config = readSupabaseConfig();
  if (!config) return null;
  const cookieStore = await cookies();
  // supabase-js lee Date.now() al cargar la sesión: que ocurra en la petición, no en el prerender.
  await io();
  return createServerClient<Database>(config.url, config.publishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll() {
        // Sin escritura: la sesión la refresca el proxy en las páginas normales.
      },
    },
  });
}
