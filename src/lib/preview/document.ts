/**
 * Vista previa segura del HTML de un creador (código NO confiable).
 *
 * Capas de protección:
 * 1. Se muestra en <iframe sandbox="allow-scripts"> SIN allow-same-origin: el
 *    navegador le da un origen opaco y único, así que no puede leer cookies,
 *    almacenamiento ni la página de Glivik, ni navegar la ventana principal.
 * 2. Se le antepone una CSP estricta: sin conexiones de red salientes
 *    (connect-src 'none' frena el envío de datos y los mineros), sin formularios,
 *    sin <base>, sin objetos ni marcos anidados. Solo puede cargar scripts,
 *    estilos, fuentes e imágenes por HTTPS (CDN habituales de los artefactos).
 * 3. Tamaño máximo; lo que lo supere no se muestra.
 *
 * Cuando Glivik tenga dominio propio, la demo se servirá además desde un dominio
 * registrable distinto (p. ej. glivik-usercontent.com). Ver docs/decisiones.md.
 */

export const PREVIEW_MAX_BYTES = 5 * 1024 * 1024;

export const PREVIEW_SANDBOX = "allow-scripts";

export const PREVIEW_CSP = [
  "default-src 'none'",
  "script-src 'unsafe-inline' 'unsafe-eval' https: blob:",
  "style-src 'unsafe-inline' https:",
  "img-src data: blob: https:",
  "font-src data: https:",
  "media-src data: blob: https:",
  "connect-src 'none'",
  "worker-src 'none'",
  "frame-src 'none'",
  "object-src 'none'",
  "form-action 'none'",
  "base-uri 'none'",
].join("; ");

const HEAD = [
  '<meta charset="utf-8">',
  `<meta http-equiv="Content-Security-Policy" content="${PREVIEW_CSP}">`,
  '<meta name="referrer" content="no-referrer">',
  '<meta name="viewport" content="width=device-width, initial-scale=1">',
].join("");

/**
 * Devuelve el documento completo, con la CSP como primer elemento del
 * documento (antes que cualquier contenido del creador), o null si no es válido.
 */
export function buildPreviewDocument(html: string): string | null {
  if (typeof html !== "string" || html.trim() === "") return null;
  if (new TextEncoder().encode(html).byteLength > PREVIEW_MAX_BYTES)
    return null;
  // La CSP va delante de todo: el navegador la aplica antes de leer el resto.
  // Si el creador declaró su propio <!doctype>, lo quitamos para no dejarlo detrás.
  const body = html.replace(/^\uFEFF?\s*<!doctype[^>]*>/i, "");
  return `<!doctype html><html><head>${HEAD}</head><body>${body}</body></html>`;
}
