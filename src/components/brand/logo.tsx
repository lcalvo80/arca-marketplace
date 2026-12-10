import { cn } from "@/lib/utils";

// Misma geometría que scripts/brand-assets.mjs (viewBox de 32 de alto).
const SYMBOL = "M21.66 14.34A8 8 0 1 0 24 20H17";
const WORD =
  "M56 19a7 7 0 1 1-14 0 7 7 0 0 1 14 0M56 12v13a4 4 0 0 1-4 4h-6M63 4v22M70 12v14M70 5.6v1.2M77 12l6 14 6-14M96 12v14M96 5.6v1.2M103 4v22M112 12l-9 8M106.6 16.8 112 26";
const SPARK =
  "M16 1.2 17.15 4.35 20.3 5.5 17.15 6.65 16 9.8 14.85 6.65 11.7 5.5 14.85 4.35Z";

type LogoProps = {
  /** «symbol»: solo la «G» con la chispa. «horizontal»: símbolo + «glivik». */
  variant?: "symbol" | "horizontal";
  /** Monocromo: la chispa toma el color del texto. */
  mono?: boolean;
  className?: string;
  /** Texto accesible. Pasa "" si el logo es decorativo (p. ej. junto al nombre). */
  title?: string;
  animated?: boolean;
  /** Fondo sobre el que va: «auto» sigue el tema; «dark» fuerza la chispa lima (p. ej. sobre ink en modo claro). */
  surface?: "auto" | "dark";
};

export function Logo({
  variant = "horizontal",
  mono = false,
  className,
  title = "Glivik",
  animated = false,
  surface = "auto",
}: LogoProps) {
  const horizontal = variant === "horizontal";
  const decorative = title === "";
  return (
    <svg
      viewBox={`0 0 ${horizontal ? 116 : 32} 32`}
      className={cn(horizontal ? "h-7 w-auto" : "size-8", className)}
      role={decorative ? undefined : "img"}
      aria-hidden={decorative || undefined}
      aria-label={decorative ? undefined : title}
    >
      <path
        d={horizontal ? SYMBOL + WORD : SYMBOL}
        fill="none"
        stroke="currentColor"
        strokeWidth={3.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d={SPARK}
        className={cn(
          mono
            ? "fill-current"
            : surface === "dark"
              ? "fill-signal"
              : "fill-signal light:fill-lagoon",
          animated && "motion-safe:animate-spark origin-[16px_5.5px]",
        )}
      />
    </svg>
  );
}
