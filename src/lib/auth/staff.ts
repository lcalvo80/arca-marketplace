import type { Database } from "@/lib/supabase/database.types";

/*
 * Roles internos (PRO-05, IAM-04). La base de datos es quien decide; esto solo
 * ordena el menú de administración y a dónde mandar a cada persona.
 */

export type StaffRole = Database["public"]["Enums"]["staff_role"];
/** Lo que pide cada área: un rol interno o ser admin. */
export type Permission = StaffRole | "admin";

export type StaffAccess = {
  isAdmin: boolean;
  roles: readonly StaffRole[];
  mfaRequired: boolean;
  mfaOk: boolean;
};

export const NO_ACCESS: StaffAccess = {
  isAdmin: false,
  roles: [],
  mfaRequired: false,
  mfaOk: true,
};

export const STAFF_ROLE_LABEL: Record<StaffRole, string> = {
  moderator: "Moderación",
  support: "Soporte",
  finance: "Finanzas",
};

export const ADMIN_AREAS: readonly {
  href: string;
  label: string;
  permission: Permission | readonly Permission[];
}[] = [
  { href: "/admin", label: "Revisión", permission: "moderator" },
  {
    href: "/admin/indicadores",
    label: "Indicadores",
    permission: ["moderator", "support", "finance"],
  },
  { href: "/admin/reportes", label: "Reportes", permission: "moderator" },
  { href: "/admin/soporte", label: "Soporte", permission: "support" },
  { href: "/admin/usuarios", label: "Usuarios", permission: "admin" },
  {
    href: "/admin/devoluciones",
    label: "Devoluciones",
    permission: ["support", "finance"],
  },
  { href: "/admin/pedidos", label: "Pedidos", permission: "finance" },
  { href: "/admin/disputas", label: "Disputas", permission: "finance" },
  {
    href: "/admin/contabilidad",
    label: "Contabilidad",
    permission: "finance",
  },
  { href: "/admin/categorias", label: "Categorías", permission: "admin" },
  { href: "/admin/destacados", label: "Destacados", permission: "admin" },
  {
    href: "/admin/compatibilidad",
    label: "Compatibilidad",
    permission: "moderator",
  },
  { href: "/admin/encuesta", label: "Encuesta", permission: "admin" },
  {
    href: "/admin/lanzamiento",
    label: "Ventas y piloto",
    permission: "admin",
  },
  { href: "/admin/ajustes", label: "Ajustes", permission: "admin" },
  { href: "/admin/auditoria", label: "Auditoría", permission: "admin" },
];

/**
 * Tiene el permiso (el admin los tiene todos), sin mirar la verificación. Con
 * una lista, basta con uno de ellos.
 */
export function holds(
  access: StaffAccess,
  permission: Permission | readonly Permission[],
): boolean {
  if (access.isAdmin) return true;
  const any: readonly Permission[] =
    typeof permission === "string" ? [permission] : permission;
  return any.some((p) => p !== "admin" && access.roles.includes(p));
}

/** Forma parte del equipo interno (admin o algún rol). */
export function isStaff(access: StaffAccess): boolean {
  return access.isAdmin || access.roles.length > 0;
}

/** Le falta la verificación en dos pasos que se exige al equipo. */
export function needsMfa(access: StaffAccess): boolean {
  return isStaff(access) && access.mfaRequired && !access.mfaOk;
}

export function areasFor(access: StaffAccess) {
  return ADMIN_AREAS.filter((a) => holds(access, a.permission));
}
