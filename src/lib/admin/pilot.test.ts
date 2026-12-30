import { describe, expect, it } from "vitest";
import { parseEmails } from "./pilot";

describe("parseEmails", () => {
  it("acepta una lista pegada y quita los repetidos", () => {
    expect(parseEmails("Ana@Ejemplo.es, b@x.com;\nana@ejemplo.es")).toEqual({
      ok: true,
      emails: ["ana@ejemplo.es", "b@x.com"],
    });
  });
  it("dice cuál está mal y no invita a nadie", () => {
    expect(parseEmails("ana@ejemplo.es otra-cosa")).toEqual({
      ok: false,
      error: "«otra-cosa» no es un correo válido.",
    });
  });
  it("rechaza listas vacías o de más de 100", () => {
    expect(parseEmails(" ").ok).toBe(false);
    const many = Array.from({ length: 101 }, (_, i) => `a${i}@x.com`).join(" ");
    expect(parseEmails(many).ok).toBe(false);
  });
});
