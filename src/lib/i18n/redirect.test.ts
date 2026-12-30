import { describe, expect, it, vi } from "vitest";
import { localePath } from "./redirect";

vi.mock("next-intl/server", () => ({ getLocale: async () => "en" }));

describe("localePath", () => {
  it("añade el idioma de la petición", async () => {
    const to = await localePath();
    expect(to("/library?error=otro")).toBe("/en/library?error=otro");
    expect(to("/")).toBe("/en");
    expect(to("/?cuenta=cerrada")).toBe("/en?cuenta=cerrada");
  });

  it("no toca lo que ya lleva idioma ni las direcciones externas", async () => {
    const to = await localePath();
    expect(to("/es/library")).toBe("/es/library");
    expect(to("https://connect.stripe.com/x")).toBe(
      "https://connect.stripe.com/x",
    );
  });
});
