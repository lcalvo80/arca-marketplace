import { SENTRY_DATA_COLLECTION, sentryDsn } from "@/lib/observability/config";

// Sentry en el navegador, solo si hay DSN (si no, ni se descarga). Errores
// sin datos personales; sin grabación de sesiones ni trazas de rendimiento.
const dsn = sentryDsn();
if (dsn) {
  void import("@sentry/nextjs")
    .then((Sentry) =>
      Sentry.init({
        dsn,
        environment: process.env.NEXT_PUBLIC_VERCEL_ENV ?? "development",
        dataCollection: { ...SENTRY_DATA_COLLECTION, httpBodies: [] },
        tracesSampleRate: 0,
      }),
    )
    .catch(() => {
      // Si el bloqueador de anuncios impide cargarlo, la web sigue igual.
    });
}
