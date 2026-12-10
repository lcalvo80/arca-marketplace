"use client";

import { useEffect } from "react";
import { useConsent } from "@/components/legal/cookie-consent";
import { posthogConfig } from "@/lib/observability/config";

const config = posthogConfig();

/**
 * Estadísticas con PostHog: solo si hay clave y la persona ha aceptado las
 * cookies de medición. Si retira el consentimiento, deja de medir y borra
 * su identificador. Solo páginas vistas: sin clics, grabaciones ni encuestas.
 */
export function Analytics() {
  const consent = useConsent();
  const accepted = consent?.analytics === true;

  useEffect(() => {
    if (!config || consent === undefined) return;
    let cancelled = false;
    void import("posthog-js")
      .then(({ default: posthog }) => {
        if (cancelled) return;
        if (!accepted) {
          if (posthog.__loaded) {
            posthog.opt_out_capturing();
            posthog.reset();
          }
          return;
        }
        if (!posthog.__loaded) {
          posthog.init(config.key, {
            api_host: config.host,
            capture_pageview: "history_change",
            capture_pageleave: false,
            // Solo lo que explica la política de cookies (SEC-05). PostHog
            // activa desde su panel otras capturas por defecto; aquí se
            // apagan en el código para no depender de esos ajustes.
            autocapture: false,
            capture_dead_clicks: false,
            capture_heatmaps: false,
            capture_performance: false,
            capture_exceptions: false,
            disable_session_recording: true,
            disable_surveys: true,
            person_profiles: "identified_only",
            persistence: "localStorage+cookie",
          });
        }
        posthog.opt_in_capturing();
      })
      .catch(() => {
        // Bloqueado por el navegador: la web funciona igual.
      });
    return () => {
      cancelled = true;
    };
  }, [accepted, consent]);

  return null;
}
