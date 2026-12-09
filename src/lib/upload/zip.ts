import { inflateRawSync } from "node:zlib";
import type { Finding } from "./findings";
import {
  ZIP_MAX_ENTRIES,
  ZIP_MAX_RATIO,
  ZIP_MAX_UNCOMPRESSED,
  ZIP_SCAN_MAX_FILE,
} from "./limits";
import { decodeText, scanText } from "./scan";

/**
 * Inspección de un .zip sin extraerlo al disco: lee el índice (directorio
 * central), rechaza rutas peligrosas (zip slip), enlaces simbólicos, cifrado,
 * ejecutables y bombas zip, y analiza el código de los archivos de texto.
 */

export type ZipEntry = {
  name: string;
  method: number;
  compressedSize: number;
  size: number;
  localHeaderOffset: number;
  encrypted: boolean;
  symlink: boolean;
};

const EOCD_SIG = 0x06054b50;
const CDH_SIG = 0x02014b50;
const LFH_SIG = 0x04034b50;

const TEXT_EXT = /\.(?:html?|m?jsx?|tsx?|css|json|svg|md|txt)$/i;
const ARCHIVE_EXT = /\.(?:zip|rar|7z|tar|gz|tgz|bz2|xz)$/i;
const EXECUTABLE_EXT =
  /\.(?:exe|dll|so|dylib|bin|sh|bash|bat|cmd|ps1|vbs|scr|msi|apk|jar|app|com|pif)$/i;
const ENTRY_EXT = /\.(?:html?|jsx|tsx)$/i;

export function isZip(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 4 &&
    bytes[0] === 0x50 &&
    bytes[1] === 0x4b &&
    bytes[2] === 0x03 &&
    bytes[3] === 0x04
  );
}

/** Ruta que, al extraer, se saldría de la carpeta o pisaría otra cosa. */
export function isUnsafeZipPath(name: string): boolean {
  return (
    name.length === 0 ||
    name.includes("\0") ||
    name.includes("\\") ||
    name.startsWith("/") ||
    /^[a-zA-Z]:/.test(name) ||
    name.split("/").some((part) => part === "..")
  );
}

function view(bytes: Uint8Array) {
  return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
}

/** Lee el índice del zip. Devuelve null si el archivo no es un zip válido. */
export function readZipEntries(bytes: Uint8Array): ZipEntry[] | null {
  const dv = view(bytes);
  // El final del directorio central está en los últimos 22 bytes + comentario (≤ 64 KB).
  let eocd = -1;
  for (
    let i = bytes.length - 22;
    i >= Math.max(0, bytes.length - 22 - 0xffff);
    i--
  ) {
    if (dv.getUint32(i, true) === EOCD_SIG) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) return null;
  const total = dv.getUint16(eocd + 10, true);
  const cdSize = dv.getUint32(eocd + 12, true);
  const cdOffset = dv.getUint32(eocd + 16, true);
  // ZIP64 (valores al máximo): no hace falta para paquetes de 25 MB.
  if (
    total === 0xffff ||
    cdOffset === 0xffffffff ||
    cdOffset + cdSize > bytes.length
  )
    return null;

  const entries: ZipEntry[] = [];
  let p = cdOffset;
  for (let n = 0; n < total; n++) {
    if (p + 46 > bytes.length || dv.getUint32(p, true) !== CDH_SIG) return null;
    const madeBy = dv.getUint16(p + 4, true) >> 8;
    const flags = dv.getUint16(p + 8, true);
    const method = dv.getUint16(p + 10, true);
    const compressedSize = dv.getUint32(p + 20, true);
    const size = dv.getUint32(p + 24, true);
    const nameLen = dv.getUint16(p + 28, true);
    const extraLen = dv.getUint16(p + 30, true);
    const commentLen = dv.getUint16(p + 32, true);
    const externalAttr = dv.getUint32(p + 38, true);
    const localHeaderOffset = dv.getUint32(p + 42, true);
    if (p + 46 + nameLen > bytes.length) return null;
    const name = new TextDecoder("utf-8").decode(
      bytes.subarray(p + 46, p + 46 + nameLen),
    );
    const unixMode = externalAttr >>> 16;
    entries.push({
      name,
      method,
      compressedSize,
      size,
      localHeaderOffset,
      encrypted: (flags & 0x1) === 1,
      symlink: madeBy === 3 && (unixMode & 0o170000) === 0o120000,
    });
    p += 46 + nameLen + extraLen + commentLen;
  }
  return entries;
}

/** Descomprime una entrada con un tope de salida. null si no se puede o miente sobre su tamaño. */
export function readZipEntry(
  bytes: Uint8Array,
  entry: ZipEntry,
  maxBytes: number,
): Uint8Array | null {
  const dv = view(bytes);
  const p = entry.localHeaderOffset;
  if (p + 30 > bytes.length || dv.getUint32(p, true) !== LFH_SIG) return null;
  const start =
    p + 30 + dv.getUint16(p + 26, true) + dv.getUint16(p + 28, true);
  const end = start + entry.compressedSize;
  if (end > bytes.length) return null;
  const data = bytes.subarray(start, end);
  const limit = Math.min(entry.size, maxBytes);
  if (entry.method === 0)
    return data.length === entry.size ? data.subarray(0, limit) : null;
  if (entry.method !== 8) return null;
  try {
    // maxOutputLength corta la descompresión si el contenido es mayor de lo declarado.
    const out = inflateRawSync(data, { maxOutputLength: limit + 1 });
    return out.length === entry.size ? new Uint8Array(out) : null;
  } catch {
    return null;
  }
}

export function inspectZip(bytes: Uint8Array): Finding[] {
  const entries = readZipEntries(bytes);
  if (!entries) {
    return [
      {
        code: "zip-invalid",
        severity: "block",
        message: "El .zip está dañado o no es un zip normal.",
      },
    ];
  }
  const findings: Finding[] = [];
  const block = (code: string, message: string, file?: string) =>
    findings.push({
      code,
      severity: "block",
      message,
      ...(file ? { file } : {}),
    });

  if (entries.length > ZIP_MAX_ENTRIES) {
    findings.push({
      code: "zip-too-many",
      severity: "block",
      message: `El .zip tiene más de ${ZIP_MAX_ENTRIES} archivos.`,
      params: { max: ZIP_MAX_ENTRIES },
    });
    return findings;
  }
  let total = 0;
  let hasEntryPoint = false;
  for (const e of entries) {
    if (isUnsafeZipPath(e.name))
      block("zip-slip", "Contiene una ruta que se sale de la carpeta.", e.name);
    if (e.symlink) block("zip-symlink", "Contiene enlaces simbólicos.", e.name);
    if (e.encrypted)
      block(
        "zip-encrypted",
        "Contiene archivos cifrados que no se pueden revisar.",
        e.name,
      );
    if (EXECUTABLE_EXT.test(e.name))
      block("zip-executable", "Contiene programas ejecutables.", e.name);
    if (ARCHIVE_EXT.test(e.name)) {
      findings.push({
        code: "zip-nested",
        severity: "warn",
        message: "Contiene otro archivo comprimido dentro.",
        file: e.name,
      });
    }
    if (ENTRY_EXT.test(e.name)) hasEntryPoint = true;
    total += e.size;
    const ratio =
      e.compressedSize > 0
        ? e.size / e.compressedSize
        : e.size > 0
          ? Infinity
          : 0;
    if (e.size > 1024 * 1024 && ratio > ZIP_MAX_RATIO) {
      block(
        "zip-bomb",
        "Un archivo se descomprime a un tamaño desproporcionado (bomba zip).",
        e.name,
      );
    }
  }
  if (total > ZIP_MAX_UNCOMPRESSED) {
    block("zip-bomb", "Descomprimido ocuparía demasiado (más de 100 MB).");
  }
  if (findings.some((f) => f.severity === "block")) return findings;

  if (!hasEntryPoint) {
    findings.push({
      code: "zip-no-entry",
      severity: "warn",
      message: "No hay ningún .html, .jsx o .tsx en el .zip.",
    });
  }
  for (const e of entries) {
    if (e.name.endsWith("/") || !TEXT_EXT.test(e.name)) continue;
    if (e.size > ZIP_SCAN_MAX_FILE) {
      findings.push({
        code: "zip-unscanned",
        severity: "warn",
        message: "Archivo de texto demasiado grande para analizarlo.",
        file: e.name,
      });
      continue;
    }
    const data = readZipEntry(bytes, e, ZIP_SCAN_MAX_FILE);
    if (!data) {
      block(
        "zip-corrupt-entry",
        "Un archivo no se puede descomprimir o su tamaño no coincide.",
        e.name,
      );
      continue;
    }
    const text = decodeText(data);
    if (text === null) {
      findings.push({
        code: "binary-text",
        severity: "warn",
        message: "Un archivo de texto contiene datos binarios.",
        file: e.name,
      });
      continue;
    }
    findings.push(...scanText(text, e.name));
  }
  return findings;
}
