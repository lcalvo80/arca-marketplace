import { describe, expect, it } from "vitest";
import { emailSchema, providerSchema } from "./schemas";

describe("emailSchema", () => {
  it("normaliza espacios y mayúsculas", () => {
    expect(emailSchema.parse("  Ana@Example.COM ")).toBe("ana@example.com");
  });

  it("rechaza emails inválidos con un mensaje claro", () => {
    const result = emailSchema.safeParse("ana@");
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe("Escribe un email válido.");
  });
});

describe("providerSchema", () => {
  it("solo admite Google y GitHub", () => {
    expect(providerSchema.safeParse("github").success).toBe(true);
    expect(providerSchema.safeParse("facebook").success).toBe(false);
  });
});
