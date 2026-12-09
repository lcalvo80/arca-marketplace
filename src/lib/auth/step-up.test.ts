import { describe, expect, it } from "vitest";
import { needsStepUp } from "./step-up";

describe("verificación antes de tocar cobros (IAM-04)", () => {
  it("con factor activo y sesión sin verificar, la pide", () => {
    expect(needsStepUp({ currentLevel: "aal1", nextLevel: "aal2" })).toBe(true);
  });
  it("sesión ya verificada o cuenta sin factor: no la pide", () => {
    expect(needsStepUp({ currentLevel: "aal2", nextLevel: "aal2" })).toBe(
      false,
    );
    expect(needsStepUp({ currentLevel: "aal1", nextLevel: "aal1" })).toBe(
      false,
    );
    expect(needsStepUp(null)).toBe(false);
  });
});
