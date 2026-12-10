import { describe, expect, it } from "vitest";
import {
  intlLocale,
  isLocalizedPath,
  negotiateLocale,
  splitLocale,
  toLocale,
  withLocale,
} from "./locale";
import { languageAlternates, localizedAlternates } from "./metadata";
import { localizedEntries } from "./sitemap";

describe("splitLocale y withLocale", () => {
  it("separa el prefijo de idioma", () => {
    expect(splitLocale("/en/explore")).toEqual({
      locale: "en",
      path: "/explore",
    });
    expect(splitLocale("/es")).toEqual({ locale: "es", path: "/" });
    expect(splitLocale("/explore")).toEqual({ locale: null, path: "/explore" });
    expect(splitLocale("/english")).toEqual({ locale: null, path: "/english" });
    expect(splitLocale("/fr/x")).toEqual({ locale: null, path: "/fr/x" });
  });

  it("añade el prefijo a rutas internas, con su consulta", () => {
    expect(withLocale("en", "/")).toBe("/en");
    expect(withLocale("es", "/explore?q=kanban")).toBe("/es/explore?q=kanban");
    expect(withLocale("en", "https://otra.web")).toBe("https://otra.web");
  });

  it("toLocale cae al español con valores desconocidos", () => {
    expect(toLocale("en")).toBe("en");
    expect(toLocale("fr")).toBe("es");
    expect(toLocale(undefined)).toBe("es");
    expect(intlLocale("en")).toBe("en-GB");
  });
});

describe("isLocalizedPath", () => {
  it("deja fuera API, auth, vistas previas, imágenes de marca y ficheros", () => {
    for (const path of [
      "/api/search",
      "/auth/callback",
      "/preview/demo",
      "/brand/social/og",
      "/sitemap.xml",
      "/robots.txt",
    ]) {
      expect(isLocalizedPath(path), path).toBe(false);
    }
  });

  it("el resto de páginas lleva idioma", () => {
    for (const path of [
      "/",
      "/explore",
      "/a/demo",
      "/brand",
      "/apiario",
      "/a/..%2F..%2Fetc",
    ]) {
      expect(isLocalizedPath(path), path).toBe(true);
    }
  });
});

describe("negotiateLocale", () => {
  it("la cookie del selector manda", () => {
    expect(negotiateLocale("en-US,en;q=0.9", "es")).toBe("es");
  });

  it("si no, el idioma preferido del navegador que tengamos", () => {
    expect(negotiateLocale("en-US,en;q=0.9,es;q=0.8", undefined)).toBe("en");
    expect(negotiateLocale("fr-FR,fr;q=0.9,en;q=0.5", undefined)).toBe("en");
    expect(negotiateLocale("de,es;q=0.2,en;q=0.1", undefined)).toBe("es");
    expect(negotiateLocale("es;q=0.4,en;q=0.9", undefined)).toBe("en");
  });

  it("sin pistas válidas, español", () => {
    expect(negotiateLocale(null, undefined)).toBe("es");
    expect(negotiateLocale("fr,de", "xx")).toBe("es");
    expect(negotiateLocale("en;q=0", undefined)).toBe("es");
  });
});

describe("hreflang y sitemap", () => {
  it("cada página enlaza su versión en el otro idioma", () => {
    expect(languageAlternates("/explore").languages).toEqual({
      es: "/es/explore",
      en: "/en/explore",
      "x-default": "/es/explore",
    });
    expect(localizedAlternates("en", "/a/demo").canonical).toBe("/en/a/demo");
    expect(localizedAlternates("zz", "/a/demo").canonical).toBe("/es/a/demo");
  });

  it("el sitemap tiene una entrada por idioma", () => {
    const list = localizedEntries("https://glivik.test", "/creators", {
      priority: 0.6,
    });
    expect(list.map((e) => e.url)).toEqual([
      "https://glivik.test/es/creators",
      "https://glivik.test/en/creators",
    ]);
    expect(list[1].alternates?.languages).toEqual({
      es: "https://glivik.test/es/creators",
      en: "https://glivik.test/en/creators",
    });
    expect(list[0].priority).toBe(0.6);
  });
});
