import { getArtifact } from "@/lib/catalog/queries";
import { PREVIEW_CSP, PREVIEW_SANDBOX } from "@/lib/preview/document";
import { loadPreviewDocument } from "@/lib/preview/load";

/**
 * Sirve la demo de un artefacto como documento aislado. La cabecera CSP `sandbox`
 * le da un origen opaco incluso si alguien abre esta URL directamente en una
 * pestaña: no puede leer cookies ni almacenamiento de Arca.
 */
const SECURITY_HEADERS = {
  "Content-Security-Policy": `sandbox ${PREVIEW_SANDBOX}; ${PREVIEW_CSP}; frame-ancestors 'self'`,
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "Permissions-Policy":
    "camera=(), microphone=(), geolocation=(), payment=(), usb=(), clipboard-read=()",
  "Cross-Origin-Opener-Policy": "same-origin",
};

export async function GET(
  _request: Request,
  { params }: RouteContext<"/preview/[slug]">,
) {
  const { slug } = await params;
  const artifact = await getArtifact(slug);
  const doc = artifact?.demoUrl
    ? await loadPreviewDocument(artifact.demoUrl)
    : null;
  if (!doc) {
    return new Response("Vista previa no disponible.", {
      status: 404,
      headers: {
        ...SECURITY_HEADERS,
        "Content-Type": "text/plain; charset=utf-8",
      },
    });
  }
  return new Response(doc, {
    headers: {
      ...SECURITY_HEADERS,
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "public, max-age=300, s-maxage=300",
    },
  });
}
