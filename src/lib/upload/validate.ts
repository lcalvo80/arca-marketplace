import type { Finding } from "./findings";
import { DEMO_MAX_BYTES, IMAGE_MAX_BYTES, PACKAGE_MAX_BYTES } from "./limits";
import { decodeText, scanText } from "./scan";
import { inspectZip, isZip } from "./zip";

/** Validación de lo que sube un creador, mirando el contenido real y no solo el nombre. */

export type PackageKind = "html" | "jsx" | "tsx" | "zip";

export type ValidationResult<K extends string> =
  | { ok: true; kind: K; findings: Finding[] }
  | { ok: false; findings: Finding[] };

const block = (code: string, message: string): Finding => ({
  code,
  severity: "block",
  message,
});

function extension(name: string): string {
  const dot = name.lastIndexOf(".");
  return dot < 0 ? "" : name.slice(dot + 1).toLowerCase();
}

export function validatePackage(
  name: string,
  bytes: Uint8Array,
): ValidationResult<PackageKind> {
  if (bytes.byteLength === 0)
    return { ok: false, findings: [block("empty", "El archivo está vacío.")] };
  if (bytes.byteLength > PACKAGE_MAX_BYTES) {
    return {
      ok: false,
      findings: [
        block(
          "package-too-large",
          `El paquete supera los ${PACKAGE_MAX_BYTES / 1048576} MB.`,
        ),
      ],
    };
  }
  const ext = extension(name);
  if (ext === "zip") {
    if (!isZip(bytes))
      return {
        ok: false,
        findings: [block("not-zip", "El archivo no es un .zip de verdad.")],
      };
    const findings = inspectZip(bytes);
    return findings.some((f) => f.severity === "block")
      ? { ok: false, findings }
      : { ok: true, kind: "zip", findings };
  }
  const kind: PackageKind | null =
    ext === "html" || ext === "htm"
      ? "html"
      : ext === "jsx"
        ? "jsx"
        : ext === "tsx"
          ? "tsx"
          : null;
  if (!kind) {
    return {
      ok: false,
      findings: [block("extension", "Sube un .html, .jsx, .tsx o .zip.")],
    };
  }
  const text = decodeText(bytes);
  if (text === null) {
    return {
      ok: false,
      findings: [
        block("not-text", "El archivo no es texto: no parece código."),
      ],
    };
  }
  if (kind === "html" && !/<[a-z!]/i.test(text)) {
    return {
      ok: false,
      findings: [block("not-html", "El archivo no parece HTML.")],
    };
  }
  return { ok: true, kind, findings: scanText(text) };
}

export function validateDemo(bytes: Uint8Array): ValidationResult<"html"> {
  if (bytes.byteLength === 0)
    return {
      ok: false,
      findings: [block("demo-empty", "La demo está vacía.")],
    };
  if (bytes.byteLength > DEMO_MAX_BYTES) {
    return {
      ok: false,
      findings: [block("demo-too-large", "La demo supera los 5 MB.")],
    };
  }
  const text = decodeText(bytes);
  if (text === null || !/<[a-z!]/i.test(text)) {
    return {
      ok: false,
      findings: [
        block("demo-not-html", "La demo tiene que ser un archivo .html."),
      ],
    };
  }
  return { ok: true, kind: "html", findings: scanText(text) };
}

export type MediaKind =
  | "image/png"
  | "image/jpeg"
  | "image/webp"
  | "image/gif"
  | "image/avif"
  | "video/mp4"
  | "video/webm";

/** Tipo real de una imagen o vídeo según sus primeros bytes («firma»). */
export function sniffMedia(bytes: Uint8Array): MediaKind | null {
  const b = bytes;
  const ascii = (from: number, to: number) =>
    String.fromCharCode(...b.subarray(from, to));
  if (b.length < 12) return null;
  if (b[0] === 0x89 && ascii(1, 4) === "PNG") return "image/png";
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "image/webp";
  if (ascii(0, 6) === "GIF87a" || ascii(0, 6) === "GIF89a") return "image/gif";
  if (ascii(4, 8) === "ftyp") {
    const brand = ascii(8, 12);
    if (brand === "avif" || brand === "avis") return "image/avif";
    if (/^(isom|iso2|mp41|mp42|avc1|M4V |dash)/.test(brand)) return "video/mp4";
  }
  if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3)
    return "video/webm";
  return null;
}

export function validateMedia(
  bytes: Uint8Array,
  allowVideo: boolean,
): ValidationResult<MediaKind> {
  if (bytes.byteLength > IMAGE_MAX_BYTES) {
    return {
      ok: false,
      findings: [
        block("media-too-large", "La imagen o el vídeo supera los 10 MB."),
      ],
    };
  }
  const kind = sniffMedia(bytes);
  if (!kind || (!allowVideo && kind.startsWith("video/"))) {
    return {
      ok: false,
      findings: [
        block(
          allowVideo ? "media-type-video" : "media-type",
          allowVideo
            ? "Sube una imagen (PNG, JPG, WebP, GIF, AVIF) o un vídeo (MP4, WebM)."
            : "Sube una imagen PNG, JPG, WebP, GIF o AVIF.",
        ),
      ],
    };
  }
  return { ok: true, kind, findings: [] };
}
