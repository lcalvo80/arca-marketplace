import { z } from "@/lib/zod";

/**
 * Manifiesto v1 del paquete (PKG-02, Anexo F de la especificación V2.0).
 *
 * El autor puede incluir un `manifest.json` con lo que solo él sabe (idiomas,
 * requisitos, dependencias, permisos, pasos). Lo demás lo asigna o calcula el
 * servidor: identificador, versión, licencia, lista de archivos con su huella
 * y compatibilidad (esta solo sale de pruebas registradas por Glivik, POR-02).
 */

export const MANIFEST_FILE = "manifest.json";
export const MANIFEST_SCHEMA_VERSION = 1;
export const MANIFEST_MAX_BYTES = 64 * 1024;

const SEMVER = /^\d+\.\d+\.\d+$/;
const SHA256 = /^[a-f0-9]{64}$/;
const shortText = z.string().trim().min(1).max(300);

/** Ruta relativa dentro del paquete, sin salir de la carpeta. */
export const relativePath = z
  .string()
  .min(1)
  .max(240)
  .refine(
    (p) =>
      !p.startsWith("/") &&
      !p.includes("\\") &&
      !p.includes("\0") &&
      !/^[a-zA-Z]:/.test(p) &&
      p
        .split("/")
        .every((part) => part !== "" && part !== ".." && part !== "."),
    "Ruta no válida: tiene que ser relativa y no salir del paquete.",
  );

const dependency = z.strictObject({
  name: shortText,
  version: z.string().trim().min(1).max(60),
  license: z.string().trim().min(1).max(100),
  source: z.string().trim().max(300).optional(),
  attribution: z.boolean().optional(),
});

const compatibilityEntry = z.strictObject({
  client: z.string().trim().min(1).max(60),
  plan: z.string().trim().min(1).max(60),
  method: z.string().trim().min(1).max(120),
  result: z.enum(["tested", "failed", "untested", "stale"]),
  checkedAt: z.iso.datetime(),
});

const fileEntry = z.strictObject({
  path: relativePath,
  size: z.number().int().min(0),
  sha256: z.string().regex(SHA256),
});

/** Lo que el autor puede declarar en su `manifest.json`. Todo opcional menos el esquema. */
export const authorManifestSchema = z.strictObject({
  schemaVersion: z.literal(MANIFEST_SCHEMA_VERSION, {
    error: "Versión de esquema desconocida: usa schemaVersion 1.",
  }),
  productId: z.string().optional(),
  version: z.string().optional(),
  type: z
    .literal("html", {
      error: "Por ahora solo se admiten paquetes de tipo html (PRO-04).",
    })
    .optional(),
  entrypoint: relativePath.optional(),
  locales: z
    .array(z.enum(["es", "en"]))
    .min(1)
    .max(2)
    .optional(),
  compatibility: z.array(z.unknown()).optional(),
  requirements: z.array(shortText).max(30).optional(),
  dependencies: z.array(dependency).max(50).optional(),
  permissions: z.array(shortText).max(30).optional(),
  installSteps: z.array(shortText).min(1).max(30).optional(),
  files: z.array(fileEntry).max(200).optional(),
  licenseId: z.string().optional(),
});
export type AuthorManifest = z.infer<typeof authorManifestSchema>;

/** Manifiesto final que genera el servidor y viaja dentro del ZIP entregado. */
export const manifestSchema = z.strictObject({
  schemaVersion: z.literal(MANIFEST_SCHEMA_VERSION),
  productId: z.uuid(),
  version: z.string().regex(SEMVER),
  type: z.literal("html"),
  entrypoint: relativePath,
  locales: z
    .array(z.enum(["es", "en"]))
    .min(1)
    .max(2),
  compatibility: z.array(compatibilityEntry),
  requirements: z.array(shortText).max(30),
  dependencies: z.array(dependency).max(50),
  permissions: z.array(shortText).max(30),
  installSteps: z.array(shortText).min(1).max(30),
  files: z.array(fileEntry).min(1).max(200),
  licenseId: z.string().regex(/^glivik-(personal|commercial)-v\d+$/),
});
export type Manifest = z.infer<typeof manifestSchema>;

/** Nombres de campo que nunca pueden aparecer en un manifiesto (PKG-02). */
const SENSITIVE_KEY =
  /(secret|token|passw|api[-_]?key|credential|private[-_]?key|auth|cookie|session|e-?mail)/i;

/** Devuelve la ruta del primer campo sensible que encuentre, o null. */
export function findSensitiveKey(value: unknown, path = ""): string | null {
  if (Array.isArray(value)) {
    for (const [i, item] of value.entries()) {
      const hit = findSensitiveKey(item, `${path}[${i}]`);
      if (hit) return hit;
    }
    return null;
  }
  if (value && typeof value === "object") {
    for (const [key, item] of Object.entries(value)) {
      const here = path ? `${path}.${key}` : key;
      if (SENSITIVE_KEY.test(key)) return here;
      const hit = findSensitiveKey(item, here);
      if (hit) return hit;
    }
  }
  return null;
}

/** Identificador versionado del texto de licencia que se vende con el paquete. */
export function licenseIdFor(license: "personal" | "commercial"): string {
  return `glivik-${license}-v1`;
}

/** Texto del manifiesto tal como se guarda en el ZIP: estable y legible. */
export function serializeManifest(manifest: Manifest): string {
  return `${JSON.stringify(manifest, null, 2)}\n`;
}
