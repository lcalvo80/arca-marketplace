import { describe, expect, it } from "vitest";
import {
  contrastRatio,
  hexToRgb,
  palette,
  passesAA,
  stone,
  themes,
  type ThemeName,
} from "./brand";

describe("contrastRatio", () => {
  it("negro sobre blanco es 21:1", () => {
    expect(contrastRatio("#000000", "#FFFFFF")).toBeCloseTo(21, 5);
  });

  it("es simétrico", () => {
    expect(contrastRatio(palette.ink, palette.paper)).toBe(
      contrastRatio(palette.paper, palette.ink),
    );
  });

  it("rechaza colores no válidos", () => {
    expect(() => hexToRgb("rojo")).toThrow(TypeError);
  });
});

describe("contrastes AA de la marca", () => {
  const modes: ThemeName[] = ["dark", "light"];

  for (const mode of modes) {
    const t = themes[mode];
    describe(`modo ${mode}`, () => {
      for (const surface of ["background", "card"] as const) {
        it(`texto, secundario, enlaces y errores sobre ${surface}`, () => {
          for (const text of [t.foreground, t.muted, t.link, t.destructive]) {
            expect(
              passesAA(text, t[surface]),
              `${text} sobre ${t[surface]}`,
            ).toBe(true);
          }
        });
      }

      it("texto del botón principal", () => {
        expect(passesAA(t.primaryForeground, t.primary)).toBe(true);
      });
    });
  }

  it("signal sí funciona como texto sobre ink", () => {
    expect(passesAA(palette.signal, palette.ink)).toBe(true);
  });

  it("signal NUNCA como texto sobre fondo claro (no pasa AA)", () => {
    expect(passesAA(palette.signal, palette.paper)).toBe(false);
    expect(passesAA(palette.signal, palette.paper, true)).toBe(false);
  });

  it("ink sobre signal (botón de acento) pasa AA", () => {
    expect(passesAA(palette.ink, palette.signal)).toBe(true);
  });

  it("lagoon pasa AA sobre paper", () => {
    expect(passesAA(palette.lagoon, palette.paper)).toBe(true);
  });

  it("la escala stone va de claro a oscuro", () => {
    const steps = Object.values(stone).map((hex) =>
      contrastRatio(hex, "#FFFFFF"),
    );
    for (let i = 1; i < steps.length; i++)
      expect(steps[i]).toBeGreaterThan(steps[i - 1]);
  });
});
