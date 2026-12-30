import "server-only";
import { storageUrl } from "@/lib/catalog/storage";

/** Lee una imagen, un vídeo o una demo recién subidos, por su URL pública. */
export async function readUploaded(
  bucket: "artifact-demos" | "artifact-media",
  path: string,
  maxBytes: number,
): Promise<Uint8Array | null> {
  const url = storageUrl(bucket, path);
  if (!url) return null;
  try {
    const res = await fetch(url, {
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) return null;
    const buf = new Uint8Array(await res.arrayBuffer());
    return buf.byteLength > maxBytes ? null : buf;
  } catch {
    return null;
  }
}
