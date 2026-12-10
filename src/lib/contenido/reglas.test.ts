import { describe, expect, it } from "vitest";
import {
  X_MAX,
  bloquesTexto,
  camposBrief,
  enlacesSinUtm,
  filasTabla,
  longitudX,
  validarArchivo,
  validarCarpeta,
} from "../../../scripts/contenido/reglas.mjs";

const UTM = "utm_source=x&utm_medium=brand&utm_campaign=2026-12-convocatoria";

const autoevaluacion = (nota = "5") => `
## Autoevaluación

| Criterio | Nota (1–5) | Por qué |
| -------- | ---------- | ------- |
| Claridad | ${nota} | Se entiende en 10 s |
| Gancho | 5 | Concreto |
`;

const brief = (publico = "creadores", extra = "") => `# Brief
- **ID:** 2026-12-convocatoria
- **Público:** ${publico}
- **Segmento:** C1
- **Etapa:** consideración
- **Pilar:** creadores-proceso
- **Objetivo:** apuntarse a la lista de espera de creadores
- **Fase:** G0
- **Redes:** x, instagram
- **CTA:** «Apúntate como creador»
- **Destino:** https://glivik.com/es/creators?${UTM}
- **KPI:** altas en la lista de espera con el UTM de la pieza
- **Demo:** no
${extra}
## Ganchos

| # | Gancho | Concreto | Su lenguaje | Tensión | Verdad | Total |
| - | ------ | -------- | ----------- | ------- | ------ | ----- |
| 1 | Tu herramienta vive en un chat | 3 | 3 | 2 | 3 | 11 |
| 2 | ¿Se puede cobrar por algo hecho con Claude? | 2 | 3 | 3 | 3 | 11 |
| 3 | No vendes un chat | 2 | 2 | 3 | 3 | 10 |
| 4 | De conversación a ficha | 2 | 2 | 2 | 3 | 9 |
| 5 | El error al compartir herramientas | 2 | 3 | 2 | 3 | 10 |

## Fuentes de cada afirmación

| Afirmación | Fuente |
| ---------- | ------ |
| Comisión del 20 % | hechos.md · Dinero |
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
    const p = validarArchivo("brief.md", "- **ID:** a\n").join("\n");
    for (const campo of ["Público", "Segmento", "Etapa", "Pilar", "KPI", "CTA"])
      expect(p).toContain(`«${campo}»`);
  });
  it("exige etapa y pilar válidos, cinco ganchos y fuentes", () => {
    const md = brief()
      .replace("consideración", "viralidad")
      .replace("creadores-proceso", "memes")
      .replace(/\| 5 \|.*\n/, "")
      .replace(/\| Comisión.*\n/, "");
    const p = validarArchivo("brief.md", md).join("\n");
    expect(p).toMatch(/Etapa «viralidad» no válida/);
    expect(p).toMatch(/Pilar «memes» no válido/);
    expect(p).toMatch(/hay 4 y hacen falta al menos 5/);
    expect(p).toMatch(/Fuentes/);
  });
  it("acepta la etapa sin acento", () => {
    const md = brief().replace("consideración", "consideracion");
    expect(validarArchivo("brief.md", md)).toEqual([]);
  });
  it("en revisión exige autoevaluación con notas de 4 o más", () => {
    const enRevision = "- **Estado:** En revisión\n";
    expect(
      validarArchivo("brief.md", brief("creadores", enRevision)).join(),
    ).toMatch(/falta la tabla/);
    expect(
      validarArchivo(
        "brief.md",
        brief("creadores", enRevision) + autoevaluacion(),
      ),
    ).toEqual([]);
    expect(
      validarArchivo(
        "brief.md",
        brief("creadores", enRevision) + autoevaluacion("3"),
      ).join(),
    ).toMatch(/«Claridad» tiene 3/);
    expect(
      validarArchivo(
        "brief.md",
        brief("creadores", enRevision) + autoevaluacion(""),
      ).join(),
    ).toMatch(/falta la nota de «Claridad»/);
  });
  it("no pide autoevaluación mientras la pieza se prepara", () => {
    const preparando = "- **Estado:** Preparando\n";
    expect(validarArchivo("brief.md", brief("creadores", preparando))).toEqual(
      [],
    );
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

describe("filasTabla", () => {
  it("lee las filas de la tabla bajo un título y para en el siguiente", () => {
    const md =
      "## Fuentes\n\n| A | B |\n| - | - |\n| x | y |\n\n## Otra\n| z | w |\n";
    expect(filasTabla(md, /^fuentes/i)).toEqual([["x", "y"]]);
    expect(filasTabla(md, /^nada/i)).toEqual([]);
  });
});

describe("CTA y hashtags", () => {
  const cta = "«Apúntate como creador»";
  it("exige la CTA del brief en cada red", () => {
    const sin = validarArchivo(
      "x.md",
      "## Post principal\n\n```text\nHola\n```\n",
      { cta },
    );
    expect(sin.join()).toMatch(/no usa la CTA del brief/);
    const con = validarArchivo(
      "x.md",
      "## Post principal\n\n```text\nApúntate como creador\n```\n",
      { cta },
    );
    expect(con).toEqual([]);
  });
  it("rechaza hashtags con marcas ajenas", () => {
    const p = validarArchivo(
      "instagram.md",
      "#productosdigitales #ClaudeAI\n## Texto alternativo\n",
    );
    expect(p.join()).toMatch(/Frase prohibida «#ClaudeAI»/);
    expect(
      validarArchivo(
        "instagram.md",
        "#productosdigitales\n## Texto alternativo\n",
      ),
    ).toEqual([]);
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
