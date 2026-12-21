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
  "Segmento",
  "Etapa",
  "Pilar",
  "KPI",
];

/** Etapas del embudo (habilidad estrategia-contenido, §1). */
export const ETAPAS = ["descubrimiento", "consideración", "conversión"];
/** Pilares de la matriz editorial (manual §10). */
export const PILARES = [
  "problema-solución",
  "educación-confianza",
  "creadores-proceso",
  "descubrimiento",
];
/** Mínimo de ganchos alternativos en el brief (estrategia-contenido, §5). */
export const MIN_GANCHOS = 5;
/** Nota mínima de cada criterio de la autoevaluación (estrategia-contenido, §9). */
export const NOTA_MINIMA = 4;
/** Estados del brief a partir de los cuales la autoevaluación es obligatoria. */
const ESTADOS_CON_AUTOEVALUACION =
  /^(en revisi[oó]n|aprobado|programado|publicado|medido)/i;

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
    re: /(?<![\w#])#(claude|anthropic)\w*/i,
    motivo:
      "Hashtag con una marca ajena: puede parecer una asociación con Anthropic (manual §04, R02)",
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

/** Quita acentos y pasa a minúsculas para comparar valores del brief. */
const normalizar = (t) =>
  t
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

/**
 * Filas de la primera tabla bajo un título «## …» (sin cabecera ni separador).
 * @param {string} md
 * @param {RegExp} titulo expresión que debe cumplir el texto del título
 * @returns {string[][]} celdas de cada fila, ya recortadas
 */
export function filasTabla(md, titulo) {
  const lineas = md.split("\n");
  const i = lineas.findIndex(
    (l) => /^#{2,4} /.test(l) && titulo.test(l.replace(/^#+ /, "")),
  );
  if (i < 0) return [];
  const filas = [];
  let enTabla = false;
  for (const l of lineas.slice(i + 1)) {
    if (/^#{1,4} /.test(l)) break;
    if (!l.trim().startsWith("|")) {
      if (enTabla) break;
      continue;
    }
    enTabla = true;
    filas.push(
      l
        .trim()
        .replace(/^\||\|$/g, "")
        .split("|")
        .map((c) => c.trim()),
    );
  }
  // Fuera la cabecera y la línea separadora.
  return filas.slice(2);
}

/** Problemas de estrategia del brief (secciones Ganchos, Fuentes y Autoevaluación). */
function validarEstrategiaBrief(md, campos) {
  const problemas = [];
  if (
    campos["Etapa"] &&
    !ETAPAS.map(normalizar).includes(normalizar(campos["Etapa"]))
  )
    problemas.push(
      `Etapa «${campos["Etapa"]}» no válida: ${ETAPAS.join(", ")}.`,
    );
  if (
    campos["Pilar"] &&
    !PILARES.map(normalizar).includes(normalizar(campos["Pilar"]))
  )
    problemas.push(
      `Pilar «${campos["Pilar"]}» no válido: ${PILARES.join(", ")}.`,
    );

  const ganchos = filasTabla(md, /^ganchos/i).filter((f) => f[1]);
  if (ganchos.length < MIN_GANCHOS)
    problemas.push(
      `Ganchos: hay ${ganchos.length} y hacen falta al menos ${MIN_GANCHOS} variantes puntuadas.`,
    );

  const fuentes = filasTabla(md, /^fuentes/i).filter((f) => f[0] && f[1]);
  if (!fuentes.length)
    problemas.push(
      "Fuentes: cada afirmación de la pieza necesita su fuente en la tabla (hechos.md, código o documento).",
    );

  if (ESTADOS_CON_AUTOEVALUACION.test(campos["Estado"] ?? "")) {
    const notas = filasTabla(md, /^autoevaluaci[oó]n/i).filter((f) => f[0]);
    if (!notas.length)
      problemas.push("Autoevaluación: falta la tabla con las notas.");
    for (const [criterio, nota] of notas) {
      const n = Number(nota);
      if (!nota || !Number.isFinite(n))
        problemas.push(`Autoevaluación: falta la nota de «${criterio}».`);
      else if (n < NOTA_MINIMA)
        problemas.push(
          `Autoevaluación: «${criterio}» tiene ${n}; con menos de ${NOTA_MINIMA} se reescribe antes de entregar.`,
        );
    }
  }
  return problemas;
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
 * @param {{ demo?: boolean, cta?: string }} [contexto] datos del brief de la pieza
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
    problemas.push(...validarEstrategiaBrief(texto, campos));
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

  const cta = (contexto.cta ?? "").replace(/[«»"“”]/g, "").trim();
  if (cta && !normalizar(texto).includes(normalizar(cta)))
    problemas.push(
      `${red}.md no usa la CTA del brief («${cta}»): la llamada a la acción tiene que ser la misma en todas las redes y coincidir con el destino.`,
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
