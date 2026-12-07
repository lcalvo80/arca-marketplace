import type { Instrumentation } from "next";
import { SENTRY_DATA_COLLECTION, sentryDsn } from "@/lib/observability/config";

/**
 * Sentry en el servidor. Sin NEXT_PUBLIC_SENTRY_DSN no se carga nada.
 * Sin datos personales: ni IP, ni cookies, ni cuerpos de petición.
 */
export async function register() {
  const dsn = sentryDsn();
  if (!dsn) return;
  if (
    process.env.NEXT_RUNTIME === "nodejs" ||
    process.env.NEXT_RUNTIME === "edge"
  ) {
    const Sentry = await import("@sentry/nextjs");
    Sentry.init({
      dsn,
      environment: process.env.VERCEL_ENV ?? "development",
      release: process.env.VERCEL_GIT_COMMIT_SHA,
      dataCollection: { ...SENTRY_DATA_COLLECTION, httpBodies: [] },
      tracesSampleRate: 0,
    });
  }
}

/** Errores no capturados al renderizar páginas, acciones o rutas API. */
export const onRequestError: Instrumentation.onRequestError = async (
  ...args
) => {
  if (!sentryDsn()) return;
  const Sentry = await import("@sentry/nextjs");
  Sentry.captureRequestError(...args);
};
