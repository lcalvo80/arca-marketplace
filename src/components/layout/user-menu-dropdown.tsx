"use client";

import {
  LayoutDashboardIcon,
  LibraryIcon,
  LogOutIcon,
  HeartIcon,
  ReceiptIcon,
  ShieldIcon,
  SparklesIcon,
} from "lucide-react";
import Link from "next/link";
import { signOut } from "@/app/login/actions";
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
};

export function UserMenuDropdown({ name, username, avatarUrl, role }: Props) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={`Tu cuenta (${name})`}>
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
            <LibraryIcon strokeWidth={1.5} /> Mi biblioteca
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/pedidos">
            <ReceiptIcon strokeWidth={1.5} /> Mis pedidos
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/favoritos">
            <HeartIcon strokeWidth={1.5} /> Mis favoritos
          </Link>
        </DropdownMenuItem>
        {role === "buyer" ? (
          <DropdownMenuItem asChild>
            <Link href="/onboarding/creador">
              <SparklesIcon strokeWidth={1.5} /> Hazte creador
            </Link>
          </DropdownMenuItem>
        ) : (
          <DropdownMenuItem asChild>
            <Link href="/dashboard">
              <LayoutDashboardIcon strokeWidth={1.5} /> Panel de creador
            </Link>
          </DropdownMenuItem>
        )}
        {role === "admin" ? (
          <DropdownMenuItem asChild>
            <Link href="/admin">
              <ShieldIcon strokeWidth={1.5} /> Administración
            </Link>
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuSeparator />
        <form action={signOut}>
          <DropdownMenuItem asChild>
            <button type="submit" className="w-full">
              <LogOutIcon strokeWidth={1.5} /> Cerrar sesión
            </button>
          </DropdownMenuItem>
        </form>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
