import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/supabase/session";
import { UserMenuDropdown } from "./user-menu-dropdown";

/** Botón «Entrar» o menú de la cuenta. Lee la sesión: va dentro de <Suspense>. */
export async function UserMenu() {
  const user = await getCurrentUser();
  if (!user) {
    const t = await getTranslations("header");
    return (
      <Button asChild variant="outline">
        <Link href="/login">{t("signIn")}</Link>
      </Button>
    );
  }
  return (
    <UserMenuDropdown
      name={user.displayName ?? user.username}
      username={user.username}
      avatarUrl={user.avatarUrl}
      role={user.role}
      staff={user.staff}
    />
  );
}
