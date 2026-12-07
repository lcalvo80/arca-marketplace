import { describe, expect, it } from "vitest";
import { parseEnabledProviders } from "./providers";

describe("parseEnabledProviders", () => {
  it("devuelve solo los proveedores activados", () => {
    expect(
      parseEnabledProviders({
        external: { google: true, github: false, email: true },
      }),
    ).toEqual(["google"]);
  });

  it("ignora respuestas raras", () => {
    expect(parseEnabledProviders(null)).toEqual([]);
    expect(parseEnabledProviders({ external: "x" })).toEqual([]);
    expect(parseEnabledProviders({ external: { google: "true" } })).toEqual([]);
  });
});
