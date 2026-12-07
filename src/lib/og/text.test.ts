import { describe, expect, it } from "vitest";
import { clampText } from "./text";

describe("clampText", () => {
  it("deja igual un texto corto y normaliza espacios", () => {
    expect(clampText("  Hola   mundo ", 20)).toBe("Hola mundo");
  });

  it("recorta por palabra y añade puntos suspensivos", () => {
    expect(clampText("Planificador semanal de tareas", 20)).toBe(
      "Planificador…",
    );
  });

  it("corta a mitad si no hay un espacio razonable", () => {
    expect(clampText("abcdefghijklmnopqrstuvwxyz", 10)).toBe("abcdefghi…");
  });
});
