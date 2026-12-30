"use client";

import { RotateCwIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect } from "react";
import { EmptyState } from "@/components/marketplace/empty-state";
import { Button } from "@/components/ui/button";
import { sentryDsn } from "@/lib/observability/config";

/** Si algo falla al cargar una página, se explica sin detalles técnicos y se ofrece reintentar. */
export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations("error");
  // Este error lo ha recogido la página: se envía a Sentry si está activo.
  useEffect(() => {
    if (!sentryDsn()) return;
    void import("@sentry/nextjs")
      .then((Sentry) => Sentry.captureException(error))
      .catch(() => {});
  }, [error]);
  return (
    <main
      id="contenido"
      tabIndex={-1}
      className="mx-auto w-full max-w-6xl flex-1 px-4 py-16 outline-none sm:px-6"
    >
      <h1 className="sr-only">{t("heading")}</h1>
      <EmptyState
        title={t("title")}
        description={t("description")}
        action={
          <Button onClick={reset}>
            <RotateCwIcon strokeWidth={1.5} aria-hidden />
            {t("retry")}
          </Button>
        }
      />
    </main>
  );
}
