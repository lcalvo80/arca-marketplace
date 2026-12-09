import { describe, expect, it } from "vitest";
import { creatorErrorText } from "./error-text";

const messages: Record<string, string> = {
  titleMin: "The title needs at least 3 characters.",
  maxChars: "{max} characters at most.",
};
const t = Object.assign(
  (key: string, values?: { max: number }) =>
    messages[key].replace("{max}", String(values?.max)),
  { has: (key: string) => key in messages },
);

describe("creatorErrorText", () => {
  it("traduce códigos y su límite", () => {
    expect(creatorErrorText(t, "titleMin")).toBe(
      "The title needs at least 3 characters.",
    );
    expect(creatorErrorText(t, "maxChars:80")).toBe("80 characters at most.");
  });

  it("deja tal cual lo que no es un código", () => {
    expect(creatorErrorText(t, "No se ha podido guardar.")).toBe(
      "No se ha podido guardar.",
    );
  });
});

describe("códigos de los esquemas del creador", () => {
  it("todos tienen texto en los dos idiomas", async () => {
    const { missingForReview, PLACEHOLDER_TITLE } = await import("./schemas");
    const es = (await import("../../../messages/es.json")).default
      .creatorErrors as Record<string, string>;
    const en = (await import("../../../messages/en.json")).default
      .creatorErrors as Record<string, string>;
    const codes = missingForReview({
      title: PLACEHOLDER_TITLE,
      tagline: null,
      descriptionMd: null,
      categoryId: null,
      coverPath: null,
      hasPackage: false,
    });
    for (const code of [...codes, "titleMin", "maxChars", "httpsLink"]) {
      expect(es[code], code).toBeTruthy();
      expect(en[code], code).toBeTruthy();
    }
  });
});
