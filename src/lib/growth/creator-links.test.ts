import { describe, expect, it } from "vitest";
import {
  BADGE_PATH,
  badgeSnippets,
  campaignSlug,
  CHANNELS,
  creatorLink,
  isChannel,
  profileTexts,
} from "./creator-links";

const siteUrl = "https://glivik.test/";

describe("creatorLink (GTM-03)", () => {
  it("perfil: canal como origen, medio creator y campaña por defecto", () => {
    const url = new URL(
      creatorLink({
        siteUrl,
        target: { kind: "profile", username: "lucia" },
        channel: "linkedin",
      }),
    );
    expect(url.origin + url.pathname).toBe("https://glivik.test/c/lucia");
    expect(url.searchParams.get("utm_source")).toBe("linkedin");
    expect(url.searchParams.get("utm_medium")).toBe("creator");
    expect(url.searchParams.get("utm_campaign")).toBe("perfil-lucia");
  });

  it("producto con campaña escrita a mano, limpia para UTM", () => {
    const url = new URL(
      creatorLink({
        siteUrl,
        target: { kind: "artifact", slug: "panel-de-ventas" },
        channel: "newsletter",
        campaign: "  Lanzamiento Enero!! ",
      }),
    );
    expect(url.pathname).toBe("/a/panel-de-ventas");
    expect(url.searchParams.get("utm_campaign")).toBe("lanzamiento-enero");
  });

  it("una campaña sin letras útiles cae en la de por defecto", () => {
    const url = new URL(
      creatorLink({
        siteUrl,
        target: { kind: "artifact", slug: "quiz" },
        channel: "x",
        campaign: "¡¡¡",
      }),
    );
    expect(url.searchParams.get("utm_campaign")).toBe("quiz");
  });
});

describe("campaignSlug", () => {
  it("quita acentos y símbolos, y corta a 40 caracteres", () => {
    expect(campaignSlug("Campaña de Verano 2027")).toBe(
      "campana-de-verano-2027",
    );
    expect(campaignSlug("a".repeat(39) + "-bcd")).toBe("a".repeat(39));
    expect(campaignSlug("")).toBe("");
  });
});

describe("canales", () => {
  it("reconoce solo los de la lista", () => {
    for (const c of CHANNELS) expect(isChannel(c.id)).toBe(true);
    expect(isChannel("email-masivo")).toBe(false);
  });
});

describe("kit de perfil", () => {
  it("la insignia enlaza al perfil con UTM y usa la imagen pública", () => {
    const b = badgeSnippets({ siteUrl, username: "lucia" });
    expect(b.html).toContain(`src="https://glivik.test${BADGE_PATH}"`);
    expect(b.html).toContain("utm_campaign=insignia");
    expect(b.markdown).toMatch(/^\[!\[Disponible en Glivik\]\(/);
  });

  it("los textos llevan el enlace de su red y no prometen ingresos", () => {
    const t = profileTexts({
      siteUrl,
      username: "lucia",
      published: 3,
    });
    expect(t.x).toContain("utm_source=x");
    expect(t.x).toContain("mis 3 artefactos");
    expect(t.linkedin).toContain("utm_source=linkedin");
    expect(`${t.x} ${t.linkedin}`).not.toMatch(/gana|ingresos|oficial/i);
    expect(profileTexts({ siteUrl, username: "u", published: 1 }).x).toContain(
      "mi artefacto",
    );
  });

  it("textos en inglés", () => {
    const t = profileTexts({
      siteUrl,
      username: "lucia",
      published: 3,
      locale: "en",
    });
    expect(t.x).toContain("my 3 artifacts");
    expect(t.x).toContain("utm_source=x");
    expect(t.linkedin).toContain("utm_source=linkedin");
    expect(`${t.x} ${t.linkedin}`).not.toMatch(/earn|income|official/i);
  });
});
