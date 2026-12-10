import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type EmptyStateProps = {
  title: string;
  description?: string;
  /** Llamada a la acción (normalmente un Button). */
  action?: ReactNode;
  className?: string;
};

/** Estado vacío con ilustración geométrica (las piezas del logo) y una acción clara. */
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
        <g className="fill-signal light:fill-lagoon">
          <rect
            x="31"
            y="15"
            width="16"
            height="15"
            rx="4"
            fillOpacity={0.55}
          />
          <rect x="30" y="33" width="16" height="15" rx="4" fillOpacity={0.7} />
          <rect x="18" y="23" width="17" height="16" rx="4" />
        </g>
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
