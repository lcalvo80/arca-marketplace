import { cacheLife } from "next/cache";
import { readSupabaseConfig } from "./config";

export const OAUTH_PROVIDERS = ["google", "github"] as const;
export type OAuthProvider = (typeof OAUTH_PROVIDERS)[number];

/** Lee de la respuesta de `/auth/v1/settings` qué proveedores están activados. */
export function parseEnabledProviders(settings: unknown): OAuthProvider[] {
  if (!settings || typeof settings !== "object") return [];
  const external = (settings as { external?: unknown }).external;
  if (!external || typeof external !== "object") return [];
  return OAUTH_PROVIDERS.filter(
    (p) => (external as Record<string, unknown>)[p] === true,
  );
}

/**
 * Proveedores de login activados en Supabase. Así el botón de Google o GitHub
 * solo aparece cuando de verdad funciona. Se consulta como mucho cada pocos
 * minutos; si Supabase no responde, no se muestra ninguno (el correo sigue).
 */
export async function enabledOAuthProviders(): Promise<OAuthProvider[]> {
  "use cache";
  cacheLife("minutes");
  const config = readSupabaseConfig();
  if (!config) return [];
  try {
    const response = await fetch(`${config.url}/auth/v1/settings`, {
      headers: { apikey: config.publishableKey },
      signal: AbortSignal.timeout(3000),
    });
    if (!response.ok) return [];
    return parseEnabledProviders(await response.json());
  } catch {
    return [];
  }
}
