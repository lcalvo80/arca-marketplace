/**
 * Rutas de Storage de un artefacto. La primera carpeta es siempre el usuario:
 * las reglas de Storage solo dejan escribir en la carpeta propia.
 *   <usuario>/<artefacto>/package/<marca>-<archivo>
 *   <usuario>/<artefacto>/demo/<marca>-<archivo>
 *   <usuario>/<artefacto>/media/<marca>-<archivo>
 */

export type UploadPurpose = "package" | "demo" | "cover" | "screenshot";

/** Los paquetes no están: van a cuarentena y los guarda el servidor (MOD-01). */
export const BUCKET_FOR: Record<
  Exclude<UploadPurpose, "package">,
  "artifact-demos" | "artifact-media"
> = {
  demo: "artifact-demos",
  cover: "artifact-media",
  screenshot: "artifact-media",
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return UUID.test(value);
}

/** Nombre de archivo seguro: sin carpetas, acentos ni caracteres raros. */
export function safeFileName(name: string): string {
  const base = name.split(/[\\/]/).pop() ?? "";
  const dot = base.lastIndexOf(".");
  const stem = dot > 0 ? base.slice(0, dot) : base;
  const ext = dot > 0 ? base.slice(dot + 1) : "";
  const clean = (s: string) =>
    s
      .normalize("NFD")
      .replace(/\p{M}/gu, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  const safeStem = clean(stem).slice(0, 60) || "archivo";
  const safeExt = clean(ext).slice(0, 10);
  return safeExt ? `${safeStem}.${safeExt}` : safeStem;
}

export function uploadPath(opts: {
  userId: string;
  artifactId: string;
  purpose: UploadPurpose;
  fileName: string;
  stamp?: number;
}): string {
  if (!isUuid(opts.userId) || !isUuid(opts.artifactId))
    throw new Error("Identificador no válido");
  const file = safeFileName(opts.fileName);
  const folder =
    opts.purpose === "package"
      ? "package"
      : opts.purpose === "demo"
        ? "demo"
        : "media";
  return `${opts.userId}/${opts.artifactId}/${folder}/${opts.stamp ?? Date.now()}-${file}`;
}

/** ¿La ruta pertenece a este usuario y artefacto, y al tipo de archivo esperado? */
export function isOwnPath(
  path: string,
  userId: string,
  artifactId: string,
  purpose: UploadPurpose,
): boolean {
  const folder =
    purpose === "package" ? "package" : purpose === "demo" ? "demo" : "media";
  const prefix = `${userId}/${artifactId}/${folder}/`;
  return (
    path.startsWith(prefix) &&
    !path.slice(prefix.length).includes("/") &&
    !path.includes("..")
  );
}
