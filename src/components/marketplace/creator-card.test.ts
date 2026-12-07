import { describe, expect, it } from "vitest";
import { initials } from "./creator-card";

describe("initials", () => {
  it("toma la primera letra de las dos primeras palabras", () => {
    expect(initials("Lucía Pérez")).toBe("LP");
    expect(initials("Inés (demo)")).toBe("ID");
    expect(initials("ñandú")).toBe("Ñ");
  });

  it("si no hay letras devuelve «?»", () => {
    expect(initials("  123 ")).toBe("?");
  });
});
