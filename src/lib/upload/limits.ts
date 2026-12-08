/** Límites de subida. Coinciden con los de los buckets de Supabase (PKG-03). */

export const MB = 1024 * 1024;

/** ZIP del paquete: 25 MB comprimido (PKG-03). */
export const PACKAGE_MAX_BYTES = 25 * MB;
export const DEMO_MAX_BYTES = 5 * MB;
export const IMAGE_MAX_BYTES = 10 * MB;
export const MAX_SCREENSHOTS = 8;

/** Zip: tope de lo que puede ocupar descomprimido y de número de archivos. */
export const ZIP_MAX_ENTRIES = 200;
export const ZIP_MAX_UNCOMPRESSED = 100 * MB;
/** Proporción máxima entre tamaño descomprimido y comprimido (bomba zip). */
export const ZIP_MAX_RATIO = 100;
/** Archivos de texto que se descomprimen para analizarlos. */
export const ZIP_SCAN_MAX_FILE = 2 * MB;

/** Desde la V2.0 el paquete es siempre un .zip con la estructura de la plantilla. */
export const PACKAGE_EXTENSIONS = [".zip"] as const;
/** Plantilla descargable con la estructura del paquete (PKG-06). */
export const PACKAGE_TEMPLATE_URL = "/plantilla-paquete.zip";
export const IMAGE_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/avif",
  "image/gif",
] as const;
export const VIDEO_TYPES = ["video/mp4", "video/webm"] as const;
