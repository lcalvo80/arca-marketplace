import type { Database } from "@/lib/supabase/database.types";

/**
 * Estados de una versión (MOD-04, PKG-04). La base de datos guarda el estado y
 * si es la versión actual; «publicada» es una versión aprobada que además es
 * la actual. «Subida» y «analizando» ocurren dentro de la subida.
 */
export type VersionStatus = Database["public"]["Enums"]["review_status"];

export const VERSION_STATUS_LABEL: Record<VersionStatus, string> = {
  pending: "En revisión",
  approved: "Aprobada",
  superseded: "Sustituida",
  rejected: "Rechazada",
  quarantined: "En cuarentena",
  withdrawn: "Retirada",
};

export function versionLabel(
  status: VersionStatus,
  isCurrent: boolean,
): string {
  return status === "approved" && isCurrent
    ? "Publicada"
    : VERSION_STATUS_LABEL[status];
}

/** Estados con motivo que hay que enseñar a quien lo sube. */
export function hasReason(status: VersionStatus): boolean {
  return (
    status === "rejected" || status === "quarantined" || status === "withdrawn"
  );
}

/** ¿Llegó a publicarse? Entonces los cambios van en una versión nueva. */
export function wasPublished(status: VersionStatus): boolean {
  return status === "approved" || status === "superseded";
}

/** ¿Cuenta como paquete para enviar a revisión? */
export function countsAsPackage(status: VersionStatus): boolean {
  return status === "pending" || wasPublished(status);
}

/** ¿Está esperando una decisión de moderación? */
export function awaitsModeration(status: VersionStatus): boolean {
  return status === "pending" || status === "quarantined";
}

/** Qué puede hacer el admin con una versión además de aprobarla o rechazarla. */
export function moderationMoves(status: VersionStatus): VersionStatus[] {
  switch (status) {
    case "pending":
      return ["quarantined"];
    case "quarantined":
      return ["pending", "rejected", "withdrawn"];
    case "approved":
    case "superseded":
      return ["withdrawn"];
    default:
      return [];
  }
}
