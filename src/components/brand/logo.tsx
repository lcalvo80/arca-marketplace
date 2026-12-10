import {
  LOGO_WIDTH,
  MARK_TILE_RADIUS,
  MARK_TILES,
  MARK_WIDTH,
  WORDMARK,
  WORDMARK_STROKE,
} from "@/lib/brand-mark";
import { cn } from "@/lib/utils";

type LogoProps = {
  /** «symbol»: solo las tres piezas. «horizontal»: piezas + «GLIVIK». */
  variant?: "symbol" | "horizontal";
  /** Monocromo: las piezas toman el color del texto. */
  mono?: boolean;
  className?: string;
  /** Texto accesible. Pasa "" si el logo es decorativo (p. ej. junto al nombre). */
  title?: string;
  animated?: boolean;
  /** Fondo sobre el que va: «auto» sigue el tema; «dark» fuerza las piezas lima (p. ej. sobre ink en modo claro). */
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
      viewBox={`0 0 ${horizontal ? LOGO_WIDTH : MARK_WIDTH} 32`}
      className={cn(horizontal ? "h-7 w-auto" : "size-8", className)}
      role={decorative ? undefined : "img"}
      aria-hidden={decorative || undefined}
      aria-label={decorative ? undefined : title}
    >
      <g
        className={cn(
          mono
            ? "fill-current"
            : surface === "dark"
              ? "fill-signal"
              : "fill-signal light:fill-lagoon",
          animated && "motion-safe:animate-spark origin-center",
        )}
      >
        {MARK_TILES.map(({ x, y, width, height, opacity }) => (
          <rect
            key={`${x}-${y}`}
            x={x}
            y={y}
            width={width}
            height={height}
            rx={MARK_TILE_RADIUS}
            fillOpacity={opacity}
          />
        ))}
      </g>
      {horizontal ? (
        <path
          d={WORDMARK}
          fill="none"
          stroke="currentColor"
          strokeWidth={WORDMARK_STROKE}
          strokeLinejoin="miter"
        />
      ) : null}
    </svg>
  );
}
