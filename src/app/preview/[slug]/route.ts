import { getArtifact } from "@/lib/catalog/queries";
import { loadPreviewDocument } from "@/lib/preview/load";
import { previewResponse } from "@/lib/preview/response";

/** Demo pública de un artefacto aprobado, aislada (ver ADR 0004). */
export async function GET(
  _request: Request,
  { params }: RouteContext<"/preview/[slug]">,
) {
  const { slug } = await params;
  const artifact = await getArtifact(slug);
  const doc = artifact?.demoUrl
    ? await loadPreviewDocument(artifact.demoUrl)
    : null;
  return previewResponse(doc, "public, max-age=300, s-maxage=300");
}
