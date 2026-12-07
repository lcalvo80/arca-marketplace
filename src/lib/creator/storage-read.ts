import "server-only";
import { createClient } from "@/lib/supabase/server";
import { storageUrl } from "@/lib/catalog/storage";

type Client = NonNullable<Awaited<ReturnType<typeof createClient>>>;

/**
 * Lee un archivo recién subido para validarlo. El bucket privado se lee con la
 * sesión (RLS: solo su dueño o el admin); los públicos, por su URL pública.
 */
export async function readUploaded(
  supabase: Client,
  bucket: "artifact-files" | "artifact-demos" | "artifact-media",
  path: string,
  maxBytes: number,
): Promise<Uint8Array | null> {
  if (bucket === "artifact-files") {
    const { data, error } = await supabase.storage.from(bucket).download(path);
    if (error || !data || data.size > maxBytes) return null;
    return new Uint8Array(await data.arrayBuffer());
  }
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
