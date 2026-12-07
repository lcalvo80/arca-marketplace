import Link from "next/link";
import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/supabase/session";
import { UserMenuDropdown } from "./user-menu-dropdown";

/** Botón «Entrar» o menú de la cuenta. Lee la sesión: va dentro de <Suspense>. */
export async function UserMenu() {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <Button asChild variant="outline">
        <Link href="/login">Entrar</Link>
      </Button>
    );
  }
  return (
    <UserMenuDropdown
      name={user.displayName ?? user.username}
      username={user.username}
      avatarUrl={user.avatarUrl}
      role={user.role}
    />
  );
}
