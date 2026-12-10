/*
 * Reglas mecánicas del contenido de marca (carpeta contenido/).
 * Las usan el control automático del agente de contenido
 * (scripts/contenido/validar.mjs) y sus pruebas (src/lib/contenido/reglas.test.ts).
 * Lo que necesita criterio (tono, alcance, veracidad) lo revisa el agente
 * revisor-contenido; aquí solo va lo que se puede comprobar sin dudas.
 */

/** Límite de un post de X en una cuenta sin Premium. */
export const X_MAX = 280;
/** X cuenta cualquier enlace como 23 caracteres. */
export const X_URL_LENGTH = 23;

export const PUBLICOS = ["creadores", "consumidores"];
export const REDES = ["youtube", "x", "instagram"];
export const CAMPOS_BRIEF = [
  "ID",
  "Público",
  "Objetivo",
  "Fase",
  "Redes",
  "CTA",
  "Destino",
  "Demo",
];

/** Promesas y afirmaciones que el plan prohíbe (manual §4, GTM-01, ADR 0009). */
export const FRASES_PROHIBIDAS = [
  {
    re: /\b(app|herramienta|marketplace|tienda|partner|socio)s? oficial(es)? de (claude|anthropic)\b/i,
    motivo: "Glivik no es oficial de Anthropic ni de Claude",
  },
  {
    re: /\bofficial (claude|anthropic) (app|tool|marketplace|store|partner)s?\b/i,
    motivo: "Glivik is not official from Anthropic or Claude",
  },
  {
    re: /\b(partner|socio) de anthropic\b|\banthropic partner\b/i,
    motivo: "No hay relación con Anthropic",
  },
  {
    re: /ingresos? garantizados?|guaranteed (income|earnings|revenue)|hazte rico|get rich|dinero f[aá]cil|easy money|ingresos pasivos asegurados/i,
    motivo: "Prometer ingresos está prohibido (GTM-01)",
  },
  {
    re: /compatible con todo|funciona en cualquier (cuenta|plan)|works with (everything|any plan)|100 ?% compatible/i,
    motivo: "Solo se afirma compatibilidad probada (POR-02)",
  },
  {
    re: /instalaci[oó]n autom[aá]tica|se instala sol[oa]|one-click install|installs itself/i,
    motivo:
      "Se descarga y se reconstruye: no hay instalación automática (manual §4)",
  },
  {
    re: /\brevoluciona\w*|\brevolutioni[sz]e\w*/i,
    motivo:
      "Superlativo vacío que la guía de marca pone como ejemplo de lo que no se dice",
  },
  {
    re: /la mejor (herramienta|plataforma|tienda) del mundo|the best (tool|platform|marketplace) in the world/i,
    motivo: "Superlativo sin prueba",
  },
  {
    re: /\b(rese[nñ]as?|valoraciones|testimonios?) de (clientes|usuarios) satisfechos\b/i,
    motivo: "Nada de reseñas ni testimonios inventados (GTM-02)",
  },
];

const URL_RE = /https?:\/\/[^\s)>\]"'`]+/g;

/** Largo de un post tal como lo cuenta X (cada enlace vale 23). */
export function longitudX(texto) {
  const sinEnlaces = texto.replace(URL_RE, "x".repeat(X_URL_LENGTH));
  return [...sinEnlaces.trim()].length;
}

/** Enlaces a glivik.com sin los UTM de marca. */
export function enlacesSinUtm(texto) {
  const fallos = [];
  for (const url of texto.match(URL_RE) ?? []) {
    let u;
    try {
      u = new URL(url);
    } catch {
      continue;
    }
    if (!/(^|\.)glivik\.com$/.test(u.hostname)) continue;
    const p = u.searchParams;
    if (
      !p.get("utm_source") ||
      p.get("utm_medium") !== "brand" ||
      !p.get("utm_campaign")
    )
      fallos.push(url);
  }
  return fallos;
}

/** Bloques ```text de un archivo de copy (cada uno es un post o un texto listo para pegar). */
export function bloquesTexto(md) {
  const out = [];
  const re =
    /^#{2,4} ([^\n]+)\n(?:(?!^#{2,4} )[\s\S])*?^```text\n([\s\S]*?)^```/gm;
  for (const m of md.matchAll(re))
    out.push({ titulo: m[1].trim(), texto: m[2] });
  return out;
}

/**
 * Campos «- **Campo:** valor» del brief.
 * @param {string} md
 * @returns {Record<string, string>}
 */
export function camposBrief(md) {
  /** @type {Record<string, string>} */
  const campos = {};
  for (const m of md.matchAll(/^- \*\*([^*:]+):\*\*\s*(.*)$/gm))
    campos[m[1].trim()] = m[2].trim();
  return campos;
}

function frasesProhibidas(texto) {
  return FRASES_PROHIBIDAS.filter(({ re }) => re.test(texto)).map(
    ({ re, motivo }) => `Frase prohibida «${texto.match(re)[0]}»: ${motivo}.`,
  );
}

/**
 * Comprueba un archivo de una pieza.
 * @param {string} nombre nombre del archivo dentro de la carpeta de la pieza (p. ej. "x.md")
 * @param {string} texto contenido del archivo
 * @param {{ demo?: boolean }} [contexto] datos del brief de la pieza
 * @returns {string[]} problemas; vacío si todo está bien
 */
export function validarArchivo(nombre, texto, contexto = {}) {
  const problemas = [];
  if (!nombre.endsWith(".md")) return problemas;

  problemas.push(...frasesProhibidas(texto));
  for (const url of enlacesSinUtm(texto))
    problemas.push(
      `Enlace sin UTM de marca: ${url}. Usa utm_source=<red>&utm_medium=brand&utm_campaign=<ID>.`,
    );

  if (nombre === "brief.md") {
    const campos = camposBrief(texto);
    for (const c of CAMPOS_BRIEF)
      if (!campos[c]) problemas.push(`Falta el campo «${c}» en el brief.`);
    if (
      campos["Público"] &&
      !PUBLICOS.includes(campos["Público"].toLowerCase())
    )
      problemas.push(
        `Público «${campos["Público"]}» no válido: solo «creadores» o «consumidores» (el agente no hace contenido para un creador concreto).`,
      );
    return problemas;
  }

  const red = nombre.replace(/\.md$/, "");
  if (!REDES.includes(red)) return problemas;

  if (
    contexto.demo &&
    !/datos de ejemplo|sample data|example data/i.test(texto)
  )
    problemas.push(
      "La pieza enseña una demo: falta el aviso «datos de ejemplo» / «sample data».",
    );

  if (red === "x") {
    const bloques = bloquesTexto(texto);
    if (bloques.length === 0)
      problemas.push("x.md no tiene ningún post en un bloque ```text.");
    bloques.forEach(({ titulo, texto: post }, i) => {
      const largo = longitudX(post);
      if (largo > X_MAX)
        problemas.push(
          `X · «${titulo}»: ${largo} caracteres (máximo ${X_MAX}).`,
        );
      if (i === 0 && /https?:\/\//.test(post))
        problemas.push(
          `X · «${titulo}»: el post principal no lleva enlace (X reduce su alcance); ponlo en la primera respuesta.`,
        );
    });
  }

  if (red === "youtube") {
    if (
      !/no est[aá] afiliada ni respaldada por Anthropic|not affiliated with or endorsed by Anthropic/i.test(
        texto,
      )
    )
      problemas.push(
        "youtube.md: la descripción debe llevar el aviso de independencia («Glivik no está afiliada ni respaldada por Anthropic…»).",
      );
    if (!/^#{2,4} .*cap[ií]tulos|^#{2,4} .*chapters/im.test(texto))
      problemas.push("youtube.md: faltan los capítulos de la descripción.");
  }

  if (
    red === "instagram" &&
    !/^#{2,4} .*texto alternativo|^#{2,4} .*alt text/im.test(texto)
  )
    problemas.push(
      "instagram.md: falta la sección «Texto alternativo» de las imágenes.",
    );

  return problemas;
}

/**
 * Comprueba la carpeta de una pieza a partir de la lista de sus archivos.
 * @param {string[]} archivos rutas relativas a la carpeta de la pieza
 */
export function validarCarpeta(archivos) {
  const problemas = [];
  if (!archivos.includes("brief.md"))
    problemas.push("Falta brief.md en la carpeta de la pieza.");
  const hayVideo = archivos.some((a) => /^master\/.+\.(mp4|mov)$/i.test(a));
  if (hayVideo)
    for (const srt of ["subtitulos-es.srt", "subtitulos-en.srt"])
      if (!archivos.includes(srt))
        problemas.push(`Hay vídeo maestro pero falta ${srt}.`);
  return problemas;
}
