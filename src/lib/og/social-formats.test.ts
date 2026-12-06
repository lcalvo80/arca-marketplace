import { describe, expect, it } from "vitest";
import { isSocialFormat, socialFormats } from "./social-formats";

describe("socialFormats", () => {
  it("incluye todos los tamaños del manual de marca", () => {
    const sizes = Object.values(socialFormats).map(
      ({ width, height }) => `${width}x${height}`,
    );
    for (const s of [
      "1200x630",
      "1080x1080",
      "1080x1350",
      "1080x1920",
      "1200x675",
      "1200x627",
      "1500x500",
      "1584x396",
    ]) {
      expect(sizes).toContain(s);
    }
  });

  it("solo acepta formatos conocidos", () => {
    expect(isSocialFormat("square")).toBe(true);
    expect(isSocialFormat("toString")).toBe(false);
    expect(isSocialFormat("gigante")).toBe(false);
  });
});
