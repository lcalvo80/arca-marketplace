import { describe, expect, it } from "vitest";
import {
  countsAsPackage,
  moderationMoves,
  versionLabel,
  wasPublished,
} from "./status";

describe("estados de versión (MOD-04)", () => {
  it("una aprobada que es la actual se muestra como publicada", () => {
    expect(versionLabel("approved", true)).toBe("Publicada");
    expect(versionLabel("approved", false)).toBe("Aprobada");
    expect(versionLabel("superseded", false)).toBe("Sustituida");
    expect(versionLabel("quarantined", false)).toBe("En cuarentena");
  });

  it("solo cuentan como paquete las versiones vivas", () => {
    expect(countsAsPackage("pending")).toBe(true);
    expect(countsAsPackage("superseded")).toBe(true);
    for (const s of ["rejected", "quarantined", "withdrawn"] as const)
      expect(countsAsPackage(s)).toBe(false);
    expect(wasPublished("withdrawn")).toBe(false);
  });

  it("los movimientos del admin siguen las transiciones de la base de datos", () => {
    expect(moderationMoves("pending")).toEqual(["quarantined"]);
    expect(moderationMoves("quarantined")).toEqual([
      "pending",
      "rejected",
      "withdrawn",
    ]);
    expect(moderationMoves("superseded")).toEqual(["withdrawn"]);
    expect(moderationMoves("withdrawn")).toEqual([]);
    expect(moderationMoves("rejected")).toEqual([]);
  });
});
