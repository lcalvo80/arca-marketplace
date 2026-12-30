/** `terminos@2026-12-07` → `2026-12-07`: la fecha de las condiciones aceptadas. */
export function versionDate(version: string | null): string | null {
  if (!version) return null;
  return version.split("@")[1] ?? version;
}
