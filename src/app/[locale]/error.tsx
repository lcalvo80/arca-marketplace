"use client";

import { RotateCwIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { EmptyState } from "@/components/marketplace/empty-state";
import { Button } from "@/components/ui/button";

/** Si algo falla al cargar una página, se explica sin detalles técnicos y se ofrece reintentar. */
export default function Error({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations("error");
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-16 sm:px-6">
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
