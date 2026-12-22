"use client";

import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { useConsent } from "@/components/legal/cookie-consent";
import {
  urlWithoutQuery,
  vercelInsightsEnabled,
} from "@/lib/observability/config";

const enabled = vercelInsightsEnabled();

/**
 * Vercel Analytics (visitas) y Speed Insights (velocidad real de la web), C8.
 * Igual que PostHog: apagados sin su interruptor y, encendidos, solo miden si
 * la persona acepta las cookies de medición. No instalan cookies; a Vercel le
 * llega la dirección de la página sin parámetros.
 */
export function VercelInsights() {
  const consent = useConsent();
  if (!enabled || consent?.analytics !== true) return null;
  return (
    <>
      <Analytics
        beforeSend={(event) => ({ ...event, url: urlWithoutQuery(event.url) })}
      />
      <SpeedInsights
        beforeSend={(event) => ({ ...event, url: urlWithoutQuery(event.url) })}
      />
    </>
  );
}
