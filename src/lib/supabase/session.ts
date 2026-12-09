import "server-only";
import { redirect } from "next/navigation";
import { isRole, loginPath, type Role } from "@/lib/auth/access";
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
};

/** Usuario actual con su perfil público, o null. Lee cookies: úsalo dentro de <Suspense>. */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const supabase = await createClient();
  if (!supabase) return null;

  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("username, display_name, avatar_url, role, creator_agreement_at")
    .eq("id", claims.sub)
    .maybeSingle();
  if (!profile) return null;
  // Una cuenta cerrada no vuelve a entrar (IAM-06), aunque su token siga vivo.
  const { data: closed } = await supabase.rpc("my_account").maybeSingle();
  if (closed?.closed_at) return null;

  return {
    id: claims.sub,
    email: typeof claims.email === "string" ? claims.email : null,
    username: profile.username,
    displayName: profile.display_name,
    avatarUrl: profile.avatar_url,
    role: isRole(profile.role) ? profile.role : "buyer",
    creatorAgreementAccepted: profile.creator_agreement_at !== null,
  };
}

/** Exige sesión (y rol). Redirige al login o a la portada si no se cumple. */
export async function requireUser(
  path: string,
  roles?: readonly Role[],
): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(loginPath(path));
  if (roles && !roles.includes(user.role)) redirect("/");
  return user;
}
