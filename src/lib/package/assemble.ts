import { createHash } from "node:crypto";
import type { Finding } from "@/lib/upload/findings";
import { ZIP_MAX_ENTRIES, ZIP_SCAN_MAX_FILE } from "@/lib/upload/limits";
import { decodeText } from "@/lib/upload/scan";
import { readZipEntries, readZipEntry } from "@/lib/upload/zip";
import {
  authorManifestSchema,
  findSensitiveKey,
  licenseIdFor,
  MANIFEST_FILE,
  MANIFEST_MAX_BYTES,
  manifestSchema,
  serializeManifest,
  type AuthorManifest,
  type Manifest,
} from "./manifest";
import { isLibraryCandidate, undeclaredLibraries } from "./dependencies";
import { createZip } from "./zip-writer";

/**
 * Monta el paquete final de una versión (PKG-01, PKG-02):
 * comprueba la estructura, verifica el manifiesto del autor si lo hay, genera
 * el manifiesto definitivo con la huella de cada archivo y crea el ZIP exacto
 * que recibirá el comprador. Se llama después de `inspectZip`, que ya ha
 * descartado rutas peligrosas, enlaces, cifrado, ejecutables y bombas zip.
 */

export const DEFAULT_ENTRYPOINT = "artifact.html";
/** Archivos obligatorios en la raíz, además del punto de entrada (PKG-01). */
export const REQUIRED_DOCS = [
  "INSTALL.md",
  "PROMPT.md",
  "LICENSE.md",
  "TESTS.md",
] as const;
const OPTIONAL_ROOT_FILES = new Set([
  "CHANGELOG.md",
  "THIRD_PARTY_NOTICES.md",
  "README.md",
]);
const OPTIONAL_DIRS = new Set(["assets", "examples"]);
/** Basura que añaden los sistemas operativos al comprimir: se descarta. */
const JUNK = /(^|\/)(__MACOSX\/|\.DS_Store$|Thumbs\.db$|desktop\.ini$)/;

export type AssembleInput = {
  bytes: Uint8Array;
  productId: string;
  version: string;
  license: "personal" | "commercial";
};

export type AssembleResult =
  | {
      ok: true;
      findings: Finding[];
      manifest: Manifest;
      zip: Uint8Array;
      sha256: string;
      /** Texto de PROMPT.md y TESTS.md para la guía de instalación (LIB-03). */
      docs: { prompt: string; tests: string };
    }
  | { ok: false; findings: Finding[] };

const sha256 = (data: Uint8Array) =>
  createHash("sha256").update(data).digest("hex");

/** Si todo cuelga de una única carpeta (al comprimir una carpeta), se quita. */
function stripSingleFolder(names: string[]): string {
  const first = names[0]?.split("/")[0];
  if (!first || names.some((n) => !n.includes("/"))) return "";
  return names.every((n) => n.startsWith(`${first}/`)) ? `${first}/` : "";
}

/** Máximo que se guarda de cada documento para mostrarlo en la guía. */
export const GUIDE_DOC_MAX_CHARS = 20000;

function docText(files: Map<string, Uint8Array>, name: string): string {
  const data = files.get(name);
  if (!data) return "";
  return new TextDecoder()
    .decode(data)
    .replace(/^\uFEFF/, "")
    .trim()
    .slice(0, GUIDE_DOC_MAX_CHARS);
}

export function assemblePackage(input: AssembleInput): AssembleResult {
  const findings: Finding[] = [];
  const block = (
    code: string,
    message: string,
    file?: string,
    params?: Finding["params"],
  ) =>
    findings.push({
      code,
      severity: "block",
      message,
      ...(file ? { file } : {}),
      ...(params ? { params } : {}),
    });
  const warn = (code: string, message: string, file?: string) =>
    findings.push({
      code,
      severity: "warn",
      message,
      ...(file ? { file } : {}),
    });

  const entries = readZipEntries(input.bytes);
  if (!entries) {
    block("zip-invalid", "El .zip está dañado o no es un zip normal.");
    return { ok: false, findings };
  }

  const fileEntries = entries.filter((e) => !e.name.endsWith("/"));
  const junk = fileEntries.filter((e) => JUNK.test(e.name));
  if (junk.length > 0) {
    warn(
      "pkg-junk",
      "Hemos quitado archivos que añade el sistema operativo al comprimir (__MACOSX, .DS_Store…).",
    );
  }
  const kept = fileEntries.filter((e) => !JUNK.test(e.name));
  const prefix = stripSingleFolder(kept.map((e) => e.name.normalize("NFC")));

  // Archivos con su ruta normalizada (Unicode NFC, sin la carpeta común).
  const files = new Map<string, Uint8Array>();
  const seen = new Set<string>();
  for (const e of kept) {
    const path = e.name.normalize("NFC").slice(prefix.length);
    const key = path.toLowerCase();
    if (seen.has(key)) {
      block("pkg-duplicate", "Hay dos archivos con la misma ruta.", path);
      continue;
    }
    seen.add(key);
    const data = readZipEntry(input.bytes, e, e.size);
    if (!data) {
      block(
        "zip-corrupt-entry",
        "Un archivo no se puede descomprimir o su tamaño no coincide.",
        path,
      );
      continue;
    }
    files.set(path, data);
  }
  if (files.size > ZIP_MAX_ENTRIES) {
    block(
      "zip-too-many",
      `El paquete tiene más de ${ZIP_MAX_ENTRIES} archivos (PKG-03).`,
      undefined,
      { max: ZIP_MAX_ENTRIES },
    );
  }
  if (findings.some((f) => f.severity === "block"))
    return { ok: false, findings };

  // Manifiesto del autor (opcional).
  let author: AuthorManifest | null = null;
  const rawManifest = files.get(MANIFEST_FILE);
  files.delete(MANIFEST_FILE);
  if (rawManifest) {
    const text =
      rawManifest.byteLength <= MANIFEST_MAX_BYTES
        ? decodeText(rawManifest)
        : null;
    let json: unknown = undefined;
    try {
      json = text === null ? undefined : JSON.parse(text);
    } catch {
      json = undefined;
    }
    if (json === undefined) {
      block(
        "manifest-json",
        "manifest.json no es un JSON válido en UTF-8 (máximo 64 KB).",
        MANIFEST_FILE,
      );
      return { ok: false, findings };
    }
    const sensitive = findSensitiveKey(json);
    if (sensitive) {
      block(
        "manifest-sensitive",
        `manifest.json no puede llevar datos sensibles (campo «${sensitive}»).`,
        MANIFEST_FILE,
        { field: sensitive },
      );
      return { ok: false, findings };
    }
    const parsed = authorManifestSchema.safeParse(json);
    if (!parsed.success) {
      for (const issue of parsed.error.issues.slice(0, 5)) {
        const field = issue.path.join(".") || "manifest";
        block("manifest-schema", `${field}: ${issue.message}`, MANIFEST_FILE);
      }
      return { ok: false, findings };
    }
    author = parsed.data;
  } else {
    warn(
      "manifest-missing",
      "No hay manifest.json: lo genera Glivik. Declara idiomas, requisitos y dependencias en la ficha o en un manifest.json.",
    );
  }

  // Punto de entrada y documentación obligatoria.
  const entrypoint = author?.entrypoint ?? DEFAULT_ENTRYPOINT;
  if (!/\.html?$/i.test(entrypoint)) {
    block(
      "pkg-entrypoint-type",
      "El punto de entrada tiene que ser un archivo .html.",
      entrypoint,
    );
  } else if (!files.has(entrypoint)) {
    block(
      "pkg-entrypoint",
      `Falta ${entrypoint}: es el archivo que se reconstruye en Claude.`,
      entrypoint,
    );
  }
  for (const doc of REQUIRED_DOCS) {
    if (!files.has(doc)) {
      block("pkg-missing", `Falta ${doc} en la raíz del paquete.`, doc);
    }
  }
  for (const path of files.keys()) {
    const top = path.split("/")[0];
    const allowed =
      path === entrypoint ||
      (REQUIRED_DOCS as readonly string[]).includes(path) ||
      OPTIONAL_ROOT_FILES.has(path) ||
      (path.includes("/") && OPTIONAL_DIRS.has(top));
    if (!allowed) {
      warn(
        "pkg-unexpected",
        "Archivo fuera de la estructura (usa assets/ o examples/).",
        path,
      );
    }
  }

  // PKG-05: toda biblioteca cargada desde un CDN tiene que estar declarada.
  const texts = (function* () {
    for (const [path, data] of files) {
      if (!isLibraryCandidate(path) || data.byteLength > ZIP_SCAN_MAX_FILE)
        continue;
      const text = decodeText(data);
      if (text !== null) yield [path, text] as [string, string];
    }
  })();
  for (const lib of undeclaredLibraries(texts, author?.dependencies ?? [])) {
    block(
      "pkg-undeclared-dependency",
      `Carga «${lib.name}» desde ${lib.host}, pero no está en las dependencias de manifest.json. Decláralo con su versión y licencia (PKG-05).`,
      lib.path,
      { name: lib.name, host: lib.host },
    );
  }

  // Lista de archivos con su huella, ordenada por ruta.
  const fileList = [...files.entries()]
    .map(([path, data]) => ({
      path,
      size: data.byteLength,
      sha256: sha256(data),
    }))
    .sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));

  if (author?.files) {
    const actual = new Map(fileList.map((f) => [f.path, f]));
    const declared = new Set<string>();
    for (const f of author.files) {
      if (declared.has(f.path)) {
        block("manifest-files-repeated", "Ruta repetida en files.", f.path);
        continue;
      }
      declared.add(f.path);
      const real = actual.get(f.path);
      if (!real)
        block(
          "manifest-files-absent",
          "Está en files pero no en el paquete.",
          f.path,
        );
      else if (real.sha256 !== f.sha256 || real.size !== f.size)
        block(
          "manifest-hash",
          "Su tamaño o su huella SHA-256 no coinciden.",
          f.path,
        );
    }
    for (const f of fileList) {
      if (!declared.has(f.path))
        block("manifest-files", "Está en el paquete pero no en files.", f.path);
    }
  }
  if (author?.productId && author.productId !== input.productId) {
    warn("manifest-assigned", "productId lo asigna Glivik: se ha sustituido.");
  }
  if (author?.version && author.version !== input.version) {
    findings.push({
      code: "manifest-version",
      severity: "warn",
      message: `La versión la asigna Glivik: será ${input.version}.`,
      params: { version: input.version },
    });
  }
  if (author?.compatibility && author.compatibility.length > 0) {
    warn(
      "manifest-compatibility",
      "La compatibilidad solo la registra Glivik tras probarla (POR-02): se ha vaciado.",
    );
  }
  if (!author?.locales) {
    warn("manifest-locales", "No se han declarado idiomas: se asume español.");
  }
  if (findings.some((f) => f.severity === "block"))
    return { ok: false, findings };

  const manifest = manifestSchema.parse({
    schemaVersion: 1,
    productId: input.productId,
    version: input.version,
    type: "html",
    entrypoint,
    locales: author?.locales ?? ["es"],
    compatibility: [],
    requirements: author?.requirements ?? [],
    dependencies: author?.dependencies ?? [],
    permissions: author?.permissions ?? [],
    installSteps: author?.installSteps ?? ["Sigue los pasos de INSTALL.md."],
    files: fileList,
    licenseId: licenseIdFor(input.license),
  } satisfies Manifest);

  const zip = createZip([
    ...[...files.entries()].map(([name, data]) => ({ name, data })),
    {
      name: MANIFEST_FILE,
      data: new TextEncoder().encode(serializeManifest(manifest)),
    },
  ]);
  return {
    ok: true,
    findings,
    manifest,
    zip,
    sha256: sha256(zip),
    docs: {
      prompt: docText(files, "PROMPT.md"),
      tests: docText(files, "TESTS.md"),
    },
  };
}
