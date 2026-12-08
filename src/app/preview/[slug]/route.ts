import { getArtifact } from "@/lib/catalog/queries";
import { livePreviewEnabled } from "@/lib/flags";
import { loadPreviewDocument } from "@/lib/preview/load";
import { previewResponse } from "@/lib/preview/response";

/**
 * Demo pública de un artefacto aprobado, aislada (ver ADR 0004). Apagada
 * salvo `LIVE_PREVIEW_ENABLED=1` (SEC-02, ADR 0008): responde como no encontrada.
 */
export async function GET(
  _request: Request,
  { params }: RouteContext<"/preview/[slug]">,
) {
  if (!livePreviewEnabled()) {
    return previewResponse(null, "public, max-age=300, s-maxage=300");
  }
  const { slug } = await params;
  const artifact = await getArtifact(slug);
  const doc = artifact?.demoUrl
    ? await loadPreviewDocument(artifact.demoUrl)
    : null;
  return previewResponse(doc, "public, max-age=300, s-maxage=300");
}
