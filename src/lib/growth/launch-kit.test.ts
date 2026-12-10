import { describe, expect, it } from "vitest";
import { isKitFormat, launchTexts } from "./launch-kit";

const base = {
  title: "Panel de ventas",
  tagline: "Sube un CSV y obtén gráficos al momento.",
  slug: "panel-de-ventas",
  priceCents: 1500,
  currency: "EUR" as const,
  siteUrl: "https://glivik.test/",
};

describe("kit de lanzamiento", () => {
  it("textos con enlace UTM por red", () => {
    const { x, linkedin } = launchTexts(base);
    expect(x).toContain("«Panel de ventas»");
    expect(x).toContain("al momento. Pruébalo");
    expect(x).toMatch(/15\s€/);
    expect(x).toContain(
      "https://glivik.test/a/panel-de-ventas?utm_source=x&utm_medium=social&utm_campaign=launch-panel-de-ventas",
    );
    expect(linkedin).toContain("utm_source=linkedin");
    expect(linkedin).toContain("Sube un CSV");
  });

  it("gratis y sin subtítulo", () => {
    expect(launchTexts({ ...base, tagline: "Sin punto" }).x).toContain(
      "Sin punto. Pruébalo",
    );
    const { x } = launchTexts({ ...base, priceCents: 0, tagline: null });
    expect(x).toContain("(gratis)");
    expect(x).toContain("en Glivik.");
  });

  it("el texto para X cabe en 280 caracteres", () => {
    const { x } = launchTexts({ ...base, tagline: "a".repeat(400) });
    const [text] = x.split("\n\n");
    expect(text.length + 2 + 23).toBeLessThanOrEqual(280);
  });

  it("en inglés", () => {
    const { x, linkedin } = launchTexts({ ...base, locale: "en" });
    expect(x).toContain("I just published “Panel de ventas” on Glivik");
    expect(x).toContain("Try it (€15)");
    expect(linkedin).toContain("You can try it before you get it");
    expect(launchTexts({ ...base, priceCents: 0, locale: "en" }).x).toContain(
      "(free)",
    );
  });

  it("solo formatos del kit", () => {
    expect(isKitFormat("square")).toBe(true);
    expect(isKitFormat("story")).toBe(false);
  });
});
