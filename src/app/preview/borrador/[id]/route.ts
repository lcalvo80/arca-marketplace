import { storageUrl } from "@/lib/catalog/storage";
import { isUuid } from "@/lib/creator/paths";
import { loadPreviewDocument } from "@/lib/preview/load";
import { previewResponse } from "@/lib/preview/response";
import { createReadOnlyClient } from "@/lib/supabase/server";

/**
 * Demo de un artefacto aún no publicado, para su creador y para el admin que lo
 * revisa. La base de datos (RLS) decide quién lo ve. La respuesta nunca escribe
 * cookies y no se guarda en ninguna caché compartida.
 */
export async function GET(
  _request: Request,
  { params }: RouteContext<"/preview/borrador/[id]">,
) {
  const { id } = await params;
  const supabase = await createReadOnlyClient();
  if (!supabase || !isUuid(id)) return previewResponse(null, "no-store");
  const { data } = await supabase
    .from("artifacts")
    .select("demo_path")
    .eq("id", id)
    .maybeSingle();
  const url = data?.demo_path
    ? storageUrl("artifact-demos", data.demo_path)
    : undefined;
  const doc = url ? await loadPreviewDocument(url) : null;
  return previewResponse(doc, "private, no-store");
}
