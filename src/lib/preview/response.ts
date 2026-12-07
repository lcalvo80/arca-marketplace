import { PREVIEW_CSP, PREVIEW_SANDBOX } from "./document";

/**
 * Cabeceras de la demo aislada. La CSP `sandbox` le da un origen opaco incluso
 * si alguien abre la URL directamente: no puede leer cookies ni almacenamiento.
 */
export const PREVIEW_HEADERS = {
  "Content-Security-Policy": `sandbox ${PREVIEW_SANDBOX}; ${PREVIEW_CSP}; frame-ancestors 'self'`,
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "Permissions-Policy":
    "camera=(), microphone=(), geolocation=(), payment=(), usb=(), clipboard-read=()",
  "Cross-Origin-Opener-Policy": "same-origin",
} as const;

export function previewResponse(
  doc: string | null,
  cacheControl: string,
): Response {
  if (!doc) {
    return new Response("Vista previa no disponible.", {
      status: 404,
      headers: {
        ...PREVIEW_HEADERS,
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  }
  return new Response(doc, {
    headers: {
      ...PREVIEW_HEADERS,
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": cacheControl,
    },
  });
}
