/**
 * Paleta de Glivik y utilidades de contraste (WCAG 2.2).
 * Debe coincidir con los tokens de src/app/globals.css; los tests de
 * brand.test.ts comprueban que cada pareja texto/fondo pasa AA.
 */

export const palette = {
  ink: "#0B0B0F",
  paper: "#FAFAF7",
  signal: "#C8F25A",
  lagoon: "#0E5E5A",
  success: "#22C55E",
  warning: "#F59E0B",
  danger: "#EF4444",
  info: "#3B82F6",
} as const;

/** Escala neutra cálida (stone). */
export const stone = {
  50: "#FAFAF9",
  100: "#F5F5F4",
  200: "#E7E5E4",
  300: "#D6D3D1",
  400: "#A8A29E",
  500: "#78716C",
  600: "#57534E",
  700: "#44403C",
  800: "#292524",
  900: "#1C1917",
  950: "#0C0A09",
} as const;

/** Tokens semánticos de texto por modo (los que más importan para el contraste). */
export const themes = {
  dark: {
    background: palette.ink,
    card: "#121217",
    foreground: palette.paper,
    muted: stone[400],
    primary: palette.signal,
    primaryForeground: palette.ink,
    link: "#7FD1CA",
    destructive: "#F87171",
  },
  light: {
    background: palette.paper,
    card: "#FFFFFF",
    foreground: palette.ink,
    muted: stone[600],
    primary: palette.ink,
    primaryForeground: palette.paper,
    link: palette.lagoon,
    destructive: "#B91C1C",
  },
} as const;

export type ThemeName = keyof typeof themes;

/** Mínimos WCAG AA. */
export const AA_TEXT = 4.5;
export const AA_LARGE_TEXT = 3;

function channel(value: number): number {
  const c = value / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

export function hexToRgb(hex: string): [number, number, number] {
  const match = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!match) throw new TypeError(`Color hexadecimal no válido: ${hex}`);
  const n = Number.parseInt(match[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex);
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

/** Relación de contraste entre dos colores, de 1 a 21. */
export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [relativeLuminance(a), relativeLuminance(b)].sort(
    (x, y) => y - x,
  );
  return (hi + 0.05) / (lo + 0.05);
}

export function passesAA(
  text: string,
  background: string,
  large = false,
): boolean {
  return contrastRatio(text, background) >= (large ? AA_LARGE_TEXT : AA_TEXT);
}
