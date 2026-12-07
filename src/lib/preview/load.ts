import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { CATALOG_TAG } from "@/lib/catalog/queries";
import { buildPreviewDocument, PREVIEW_MAX_BYTES } from "./document";

/**
 * Descarga la demo del creador desde el bucket público `artifact-demos` y la
 * prepara para mostrarla aislada. Solo acepta URLs de ese bucket del proyecto.
 */
export async function loadPreviewDocument(
  demoUrl: string,
): Promise<string | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_TAG);
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/+$/, "");
  if (
    !base ||
    !demoUrl.startsWith(`${base}/storage/v1/object/public/artifact-demos/`)
  ) {
    return null;
  }
  let res: Response;
  try {
    res = await fetch(demoUrl, {
      redirect: "error",
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    return null;
  }
  if (!res.ok || !res.body) return null;
  const declared = Number(res.headers.get("content-length") ?? "0");
  if (declared > PREVIEW_MAX_BYTES) return null;

  // Lee como mucho el tamaño máximo aunque el servidor mienta sobre la longitud.
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > PREVIEW_MAX_BYTES) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  const html = new TextDecoder("utf-8", { fatal: false }).decode(
    Buffer.concat(chunks),
  );
  return buildPreviewDocument(html);
}
