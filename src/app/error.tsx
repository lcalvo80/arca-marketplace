"use client";

import { RotateCwIcon } from "lucide-react";
import { EmptyState } from "@/components/marketplace/empty-state";
import { Button } from "@/components/ui/button";

/** Si algo falla al cargar una página, se explica sin detalles técnicos y se ofrece reintentar. */
export default function Error({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-16 sm:px-6">
      <h1 className="sr-only">Algo ha fallado</h1>
      <EmptyState
        title="Algo ha fallado al cargar esta página"
        description="Puede ser un fallo puntual. Vuelve a intentarlo en unos segundos."
        action={
          <Button onClick={reset}>
            <RotateCwIcon strokeWidth={1.5} aria-hidden />
            Reintentar
          </Button>
        }
      />
    </main>
  );
}
