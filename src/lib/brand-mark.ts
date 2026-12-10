// Geometría única del logo de Glivik (viewBox de 32 de alto).
// La copia scripts/brand-assets.mjs, que genera los SVG y PNG de public/brand.
// Si cambias algo aquí, cámbialo allí también y ejecuta `pnpm brand:assets`.

/** Tres piezas apiladas, como bloques que encajan. La central va delante y opaca. */
export const MARK_TILES = [
  { x: 14, y: 1.5, width: 14, height: 13, opacity: 0.55 },
  { x: 13, y: 17.5, width: 14, height: 13, opacity: 0.7 },
  { x: 3, y: 9, width: 15, height: 13.5, opacity: 1 },
] as const;
export const MARK_TILE_RADIUS = 3.6;

/** «GLIVIK» en mayúsculas, geométrico y de trazo grueso. */
export const WORDMARK =
  "M55.66 10.34A8 8 0 1 0 58 16H51M66 6V24H76.5M82 6V26M87 6.8L94.5 21.5L102 6.8M108.5 6V26M115.5 6V26M127 7.2L117.5 16.5M120.3 13.8L127.5 25.2";
export const WORDMARK_STROKE = 4.2;

export const MARK_WIDTH = 32;
export const LOGO_WIDTH = 130;
