"use client";

import {
  LayoutDashboardIcon,
  LibraryIcon,
  LifeBuoyIcon,
  LogOutIcon,
  SettingsIcon,
  HeartIcon,
  ReceiptIcon,
  ShieldIcon,
  SparklesIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { signOut } from "@/app/[locale]/login/actions";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Role } from "@/lib/auth/access";

type Props = {
  name: string;
  username: string;
  avatarUrl: string | null;
  role: Role;
  /** Admin o con rol interno: ve el acceso a la administración. */
  staff: boolean;
};

export function UserMenuDropdown({
  name,
  username,
  avatarUrl,
  role,
  staff,
}: Props) {
  const t = useTranslations("userMenu");
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={t("account", { name })}>
          <Avatar className="size-8">
            {avatarUrl ? <AvatarImage src={avatarUrl} alt="" /> : null}
            <AvatarFallback className="text-xs font-semibold">
              {name.slice(0, 1).toUpperCase()}
            </AvatarFallback>
          </Avatar>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="truncate">
          {name}
          <span className="text-muted-foreground block truncate text-xs font-normal">
            @{username}
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/library">
            <LibraryIcon strokeWidth={1.5} /> {t("library")}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/pedidos">
            <ReceiptIcon strokeWidth={1.5} /> {t("orders")}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/favoritos">
            <HeartIcon strokeWidth={1.5} /> {t("favorites")}
          </Link>
        </DropdownMenuItem>
        {role === "buyer" ? (
          <DropdownMenuItem asChild>
            <Link href="/onboarding/creador">
              <SparklesIcon strokeWidth={1.5} /> {t("becomeCreator")}
            </Link>
          </DropdownMenuItem>
        ) : (
          <DropdownMenuItem asChild>
            <Link href="/dashboard">
              <LayoutDashboardIcon strokeWidth={1.5} /> {t("dashboard")}
            </Link>
          </DropdownMenuItem>
        )}
        {staff ? (
          <DropdownMenuItem asChild>
            <Link href="/admin">
              <ShieldIcon strokeWidth={1.5} /> {t("admin")}
            </Link>
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuItem asChild>
          <Link href="/account/tickets">
            <LifeBuoyIcon strokeWidth={1.5} /> {t("tickets")}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/account/settings">
            <SettingsIcon strokeWidth={1.5} /> {t("settings")}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <form action={signOut}>
          <DropdownMenuItem asChild>
            <button type="submit" className="w-full">
              <LogOutIcon strokeWidth={1.5} /> {t("signOut")}
            </button>
          </DropdownMenuItem>
        </form>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
