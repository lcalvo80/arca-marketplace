import { describe, expect, it } from "vitest";
import {
  X_MAX,
  bloquesTexto,
  camposBrief,
  enlacesSinUtm,
  longitudX,
  validarArchivo,
  validarCarpeta,
} from "../../../scripts/contenido/reglas.mjs";

const UTM = "utm_source=x&utm_medium=brand&utm_campaign=2026-12-convocatoria";

const brief = (publico = "creadores") => `# Brief
- **ID:** 2026-12-convocatoria
- **Público:** ${publico}
- **Objetivo:** solicitudes de creador
- **Fase:** G0
- **Redes:** x, instagram
- **CTA:** Solicitar publicar
- **Destino:** https://glivik.com/es/creators?${UTM}
- **Demo:** no
`;

describe("longitudX", () => {
  it("cuenta cada enlace como 23 caracteres", () => {
    expect(longitudX("Hola https://glivik.com/es/creators?a=1")).toBe(5 + 23);
  });
  it("cuenta emojis y acentos como un carácter", () => {
    expect(longitudX("¿Qué? ✨")).toBe(7);
  });
});

describe("enlacesSinUtm", () => {
  it("exige UTM de marca solo en enlaces de glivik.com", () => {
    expect(
      enlacesSinUtm(
        `https://glivik.com/es https://www.glivik.com/es?${UTM} https://youtube.com/x`,
      ),
    ).toEqual(["https://glivik.com/es"]);
  });
  it("rechaza utm_medium distinto de brand", () => {
    expect(
      enlacesSinUtm(
        "https://glivik.com/?utm_source=x&utm_medium=creator&utm_campaign=a",
      ),
    ).toHaveLength(1);
  });
});

describe("bloquesTexto y camposBrief", () => {
  it("extrae los bloques ```text con su título", () => {
    const md =
      "## Post principal\n\n```text\nHola\n```\n\n## Respuesta\n```text\nAdiós\n```\n";
    expect(bloquesTexto(md)).toEqual([
      { titulo: "Post principal", texto: "Hola\n" },
      { titulo: "Respuesta", texto: "Adiós\n" },
    ]);
  });
  it("lee los campos del brief", () => {
    expect(camposBrief(brief())["Público"]).toBe("creadores");
  });
});

describe("validarArchivo", () => {
  it("acepta un brief completo", () => {
    expect(validarArchivo("brief.md", brief())).toEqual([]);
  });
  it("rechaza un público que no sea creadores o consumidores", () => {
    const p = validarArchivo("brief.md", brief("Ana García (creadora)"));
    expect(p.join()).toMatch(/no válido/);
  });
  it("avisa de los campos que faltan en el brief", () => {
    expect(validarArchivo("brief.md", "- **ID:** a\n")).toHaveLength(7);
  });

  it("detecta frases prohibidas en español e inglés", () => {
    const p = validarArchivo(
      "instagram.md",
      "La app oficial de Claude con ingresos garantizados. Works with everything.\n## Texto alternativo\n",
    );
    expect(p).toHaveLength(3);
  });
  it("permite el aviso de independencia", () => {
    expect(
      validarArchivo(
        "instagram.md",
        "Glivik no está afiliada ni respaldada por Anthropic.\n## Texto alternativo\nx",
      ),
    ).toEqual([]);
  });

  it("en X: límite de caracteres y sin enlace en el post principal", () => {
    const largo = "a".repeat(X_MAX + 1);
    const md = `## Post principal\n\`\`\`text\nMira https://glivik.com/?${UTM}\n\`\`\`\n## Hilo 2\n\`\`\`text\n${largo}\n\`\`\`\n`;
    const p = validarArchivo("x.md", md);
    expect(p).toHaveLength(2);
    expect(p[0]).toMatch(/primera respuesta/);
    expect(p[1]).toMatch(/281 caracteres/);
  });
  it("en X: avisa si no hay ningún post", () => {
    expect(validarArchivo("x.md", "Sin bloques")).toHaveLength(1);
  });
  it("en X: acepta el enlace en la respuesta", () => {
    const md = `## Post principal\n\`\`\`text\nHola\n\`\`\`\n## Respuesta con enlace\n\`\`\`text\nhttps://glivik.com/?${UTM}\n\`\`\`\n`;
    expect(validarArchivo("x.md", md)).toEqual([]);
  });

  it("en YouTube: exige aviso de independencia y capítulos", () => {
    expect(validarArchivo("youtube.md", "Descripción")).toHaveLength(2);
    expect(
      validarArchivo(
        "youtube.md",
        "Glivik no está afiliada ni respaldada por Anthropic.\n### Capítulos\n0:00 Inicio",
      ),
    ).toEqual([]);
  });

  it("en Instagram: exige texto alternativo", () => {
    expect(validarArchivo("instagram.md", "Pie")).toHaveLength(1);
  });

  it("con demo: exige el aviso de datos de ejemplo", () => {
    const ok = "Datos de ejemplo.\n## Texto alternativo\n";
    expect(validarArchivo("instagram.md", ok, { demo: true })).toEqual([]);
    expect(
      validarArchivo("instagram.md", "## Texto alternativo\n", { demo: true }),
    ).toHaveLength(1);
  });

  it("no revisa archivos que no son .md ni copys de otras redes", () => {
    expect(validarArchivo("subtitulos-es.srt", "revoluciona")).toEqual([]);
    expect(validarArchivo("notas.md", "texto libre")).toEqual([]);
  });
});

describe("validarCarpeta", () => {
  it("exige brief y, si hay vídeo maestro, los dos subtítulos", () => {
    expect(validarCarpeta(["x.md"])).toHaveLength(1);
    expect(
      validarCarpeta(["brief.md", "master/video-169.mp4", "subtitulos-es.srt"]),
    ).toEqual(["Hay vídeo maestro pero falta subtitulos-en.srt."]);
    expect(validarCarpeta(["brief.md", "youtube.md"])).toEqual([]);
  });
});
