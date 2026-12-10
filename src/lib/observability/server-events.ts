import "server-only";
import type { EventName, EventProps } from "./events";
import { posthogConfig } from "./config";

/** Identificador fijo: los eventos del servidor son recuentos, no personas. */
export const SERVER_DISTINCT_ID = "glivik-servidor";

export function serverEventBody(
  key: string,
  event: EventName,
  props: EventProps,
) {
  return {
    api_key: key,
    event,
    distinct_id: SERVER_DISTINCT_ID,
    properties: { ...props, $process_person_profile: false },
  };
}

/**
 * Evento anónimo desde el servidor (ventas, publicaciones, altas de creador).
 * No lleva ni el usuario ni su correo: solo datos del artefacto o del pedido.
 * Sin clave de PostHog no hace nada; si PostHog falla, no rompe nada.
 */
export async function trackServer(
  event: EventName,
  props: EventProps = {},
  fetcher: typeof fetch = fetch,
): Promise<void> {
  const config = posthogConfig();
  if (!config) return;
  try {
    await fetcher(`${config.host}/i/v0/e/`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(serverEventBody(config.key, event, props)),
      signal: AbortSignal.timeout(2000),
    });
  } catch {
    // Las estadísticas nunca bloquean una venta.
  }
}
