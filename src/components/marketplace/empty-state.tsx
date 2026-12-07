import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type EmptyStateProps = {
  title: string;
  description?: string;
  /** Llamada a la acción (normalmente un Button). */
  action?: ReactNode;
  className?: string;
};

/** Estado vacío con ilustración geométrica (la chispa) y una acción clara. */
export function EmptyState({
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center gap-4 rounded-2xl border border-dashed px-6 py-12 text-center",
        className,
      )}
    >
      <svg viewBox="0 0 64 64" className="size-16" aria-hidden>
        <circle cx="32" cy="32" r="30" className="fill-muted" />
        <path
          d="M32 14 34.6 29.4 50 32 34.6 34.6 32 50 29.4 34.6 14 32 29.4 29.4Z"
          className="fill-signal light:fill-lagoon"
        />
      </svg>
      <div className="max-w-sm space-y-1">
        {/* h2: puede ir justo bajo el h1 de la página sin saltar niveles. */}
        <h2 className="text-lg font-semibold">{title}</h2>
        {description ? (
          <p className="text-muted-foreground text-sm">{description}</p>
        ) : null}
      </div>
      {action}
    </div>
  );
}
