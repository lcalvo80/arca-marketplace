/** URLs públicas de Supabase Storage. Solo para buckets públicos (portadas, avatares, demos). */

export type PublicBucket = "artifact-media" | "avatars" | "artifact-demos";

/** Ruta de objeto válida: segmentos simples, sin «..», sin barras al inicio ni caracteres raros. */
const SAFE_PATH = /^(?!.*\.\.)[A-Za-z0-9_-][A-Za-z0-9._/-]{0,500}$/;

export function publicStorageUrl(
  baseUrl: string | undefined,
  bucket: PublicBucket,
  path: string | null | undefined,
): string | undefined {
  if (!baseUrl || !path || !SAFE_PATH.test(path)) return undefined;
  const encoded = path.split("/").map(encodeURIComponent).join("/");
  return `${baseUrl.replace(/\/+$/, "")}/storage/v1/object/public/${bucket}/${encoded}`;
}

/** Atajo con la URL configurada del proyecto. */
export function storageUrl(
  bucket: PublicBucket,
  path: string | null | undefined,
): string | undefined {
  return publicStorageUrl(process.env.NEXT_PUBLIC_SUPABASE_URL, bucket, path);
}
