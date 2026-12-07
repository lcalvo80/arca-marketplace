import { describe, expect, it } from "vitest";
import { waitlistSchema } from "./waitlist";

describe("waitlistSchema", () => {
  it("acepta un correo válido y un rol conocido", () => {
    const r = waitlistSchema.safeParse({
      email: "ana@example.com",
      role: "creator",
    });
    expect(r.success && r.data.role).toBe("creator");
  });

  it("un rol desconocido pasa a «both»", () => {
    const r = waitlistSchema.safeParse({ email: "ana@example.com", role: "x" });
    expect(r.success && r.data.role).toBe("both");
  });

  it("rechaza un correo no válido", () => {
    expect(
      waitlistSchema.safeParse({ email: "no", role: "buyer" }).success,
    ).toBe(false);
  });
});

describe("waitlistSource", () => {
  it("solo acepta páginas conocidas", async () => {
    const { waitlistSource } = await import("./waitlist");
    expect(waitlistSource("creators")).toBe("creators");
    expect(waitlistSource("waitlist")).toBe("waitlist");
    expect(waitlistSource("otra")).toBe("home");
    expect(waitlistSource(null)).toBe("home");
  });
});
