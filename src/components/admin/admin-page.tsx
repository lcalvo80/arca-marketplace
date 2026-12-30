import { Suspense, type ReactNode } from "react";
import { PageSkeleton } from "@/components/layout/page-shell";

/** Título y contenido de una página del admin; el contenido lee datos dentro de Suspense. */
export function AdminPage({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-semibold sm:text-4xl">{title}</h1>
        {description ? (
          <p className="text-muted-foreground">{description}</p>
        ) : null}
      </div>
      <Suspense fallback={<PageSkeleton />}>{children}</Suspense>
    </div>
  );
}

export function Notice({
  tone = "info",
  children,
}: {
  tone?: "info" | "error";
  children: ReactNode;
}) {
  return tone === "error" ? (
    <p
      role="alert"
      className="border-destructive/40 bg-destructive/5 rounded-2xl border p-4 text-sm"
    >
      {children}
    </p>
  ) : (
    <p role="status" className="bg-card rounded-2xl border p-4 text-sm">
      {children}
    </p>
  );
}

/** Siempre en hora de Madrid: el servidor funciona en UTC. */
export const dateTime = new Intl.DateTimeFormat("es-ES", {
  timeZone: "Europe/Madrid",
  dateStyle: "medium",
  timeStyle: "short",
});
