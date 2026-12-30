/** Nombre del archivo descargado: «<slug>-v<versión>.<extensión del paquete>». */
export function downloadFilename(
  slug: string,
  version: string,
  filePath: string,
): string {
  const match = /\.([a-z0-9]{1,8})$/i.exec(filePath);
  const ext = match ? `.${match[1].toLowerCase()}` : "";
  return `${slug}-v${version}${ext}`;
}

/** Motivo legible de un fallo de request_download (por su código de Postgres). */
export function downloadErrorKey(
  code: string | undefined,
): "limite" | "acceso" | "licencia" | "version" | "otro" {
  switch (code) {
    case "AR403":
      return "licencia";
    case "53400":
      return "limite";
    case "42501":
      return "acceso";
    case "P0002":
      return "version";
    default:
      return "otro";
  }
}

export const DOWNLOAD_ERRORS: Record<
  ReturnType<typeof downloadErrorKey> | "integridad",
  string
> = {
  integridad:
    "El archivo guardado no coincide con la versión que revisamos, así que no te lo entregamos. Ya hemos avisado al equipo.",
  limite:
    "Has hecho muchas descargas seguidas (máximo 20 por hora). Inténtalo dentro de un rato.",
  acceso: "No tienes este artefacto en tu biblioteca.",
  licencia:
    "Esa versión salió después del periodo de actualizaciones que incluye tu licencia.",
  version:
    "Este artefacto no tiene ahora ninguna versión disponible para descargar.",
  otro: "No hemos podido preparar la descarga. Inténtalo de nuevo.",
};
