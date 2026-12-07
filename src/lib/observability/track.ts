import type { EventName, EventProps } from "./events";
import { posthogConfig } from "./config";

const enabled = posthogConfig() !== null;

/**
 * Envía un evento desde el navegador. Solo funciona si PostHog ya está cargado,
 * y eso solo ocurre con clave y con las cookies de medición aceptadas; si no,
 * no hace nada (ni descarga PostHog).
 */
export function track(event: EventName, props: EventProps = {}): void {
  if (!enabled || typeof window === "undefined") return;
  void import("posthog-js")
    .then(({ default: posthog }) => {
      if (posthog.__loaded && !posthog.has_opted_out_capturing())
        posthog.capture(event, props);
    })
    .catch(() => {
      // Bloqueado por el navegador: no pasa nada.
    });
}
