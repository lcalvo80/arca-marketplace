import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { isRole, loginPath, type Role } from "@/lib/auth/access";
import {
  areasFor,
  holds,
  isStaff,
  needsMfa,
  NO_ACCESS,
  type Permission,
  type StaffAccess,
} from "@/lib/auth/staff";
import { localePath } from "@/lib/i18n/redirect";
import { createClient } from "./server";

export type CurrentUser = {
  id: string;
  email: string | null;
  username: string;
  displayName: string | null;
  avatarUrl: string | null;
  role: Role;
  /** Ha aceptado el acuerdo de creador (necesario para publicar). */
  creatorAgreementAccepted: boolean;
  /** Admin o con algún rol interno (moderación, soporte, finanzas). */
  staff: boolean;
};

/** Fila de acceso interno; la cabecera, la página y sus permisos comparten la lectura. */
const readStaffAccess = cache(async () => {
  const supabase = await createClient();
  if (!supabase) return null;
  const { data } = await supabase.rpc("my_staff_access").maybeSingle();
  return data;
});

/**
 * Usuario actual con su perfil público, o null. Lee cookies: úsalo dentro de
 * <Suspense>. Se lee una vez por petición (nunca se comparte entre peticiones).
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const supabase = await createClient();
  if (!supabase) return null;

  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return null;

  const [{ data: profile }, { data: closed }, access] = await Promise.all([
    supabase
      .from("profiles")
      .select("username, display_name, avatar_url, role, creator_agreement_at")
      .eq("id", claims.sub)
      .maybeSingle(),
    supabase.rpc("my_account").maybeSingle(),
    readStaffAccess(),
  ]);
  if (!profile) return null;
  // Una cuenta cerrada no vuelve a entrar (IAM-06), aunque su token siga vivo.
  if (closed?.closed_at) return null;

  return {
    id: claims.sub,
    email: typeof claims.email === "string" ? claims.email : null,
    username: profile.username,
    displayName: profile.display_name,
    avatarUrl: profile.avatar_url,
    role: isRole(profile.role) ? profile.role : "buyer",
    creatorAgreementAccepted: profile.creator_agreement_at !== null,
    staff: Boolean(access && (access.is_admin || access.roles.length > 0)),
  };
});

/** Acceso interno de la persona con sesión (sin sesión, ninguno). */
export async function getStaffAccess(): Promise<StaffAccess> {
  const data = await readStaffAccess();
  if (!data) return NO_ACCESS;
  return {
    isAdmin: data.is_admin,
    roles: data.roles,
    mfaRequired: data.mfa_required,
    mfaOk: data.mfa_ok,
  };
}

/**
 * Exige un permiso interno (PRO-05). Sin él, a la portada; si falta la
 * verificación en dos pasos exigida al equipo (IAM-04), a la página de
 * seguridad para completarla y volver.
 */
export async function requireStaff(
  path: string,
  permission: Permission | readonly Permission[],
): Promise<CurrentUser> {
  const to = await localePath();
  const user = await requireUser(path);
  const access = await getStaffAccess();
  if (!isStaff(access)) redirect(to("/"));
  if (!holds(access, permission))
    redirect(to(areasFor(access)[0]?.href ?? "/"));
  if (needsMfa(access))
    redirect(to(`/account/seguridad?next=${encodeURIComponent(path)}`));
  return user;
}

/** Exige sesión (y rol). Redirige al login o a la portada si no se cumple. */
export async function requireUser(
  path: string,
  roles?: readonly Role[],
): Promise<CurrentUser> {
  const to = await localePath();
  const user = await getCurrentUser();
  if (!user) redirect(to(loginPath(path)));
  if (roles && !roles.includes(user.role)) redirect(to("/"));
  return user;
}
