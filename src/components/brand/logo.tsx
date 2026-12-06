import { cn } from "@/lib/utils";

// Misma geometría que scripts/brand-assets.mjs (viewBox de 32 de alto).
const SYMBOL = "M6 28 13.2 10.5M26 28 18.8 10.5M9.6 20.5h12.8";
const WORD =
  "M56 12v14M56 19a7 7 0 1 1-14 0 7 7 0 0 1 14 0M62 26V18a6 6 0 0 1 6-6h1.5M87.95 14.05a7 7 0 1 0 0 9.9M107 12v14M107 19a7 7 0 1 1-14 0 7 7 0 0 1 14 0";
const SPARK =
  "M16 1.2 17.15 4.35 20.3 5.5 17.15 6.65 16 9.8 14.85 6.65 11.7 5.5 14.85 4.35Z";

type LogoProps = {
  /** «symbol»: solo el cofre con la chispa. «horizontal»: símbolo + «arca». */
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
  title = "Arca",
  animated = false,
  surface = "auto",
}: LogoProps) {
  const horizontal = variant === "horizontal";
  const decorative = title === "";
  return (
    <svg
      viewBox={`0 0 ${horizontal ? 110 : 32} 32`}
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
