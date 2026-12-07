"use client";

import { Compass, House, Library, Sparkles } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";

const ITEMS = [
  { href: "/", key: "home", icon: House },
  { href: "/explore", key: "explore", icon: Compass },
  { href: "/library", key: "library", icon: Library },
  { href: "/creators", key: "sell", icon: Sparkles },
] as const;

function isActive(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

/**
 * Barra de navegación inferior, solo en móvil (SPEC §4). Objetivos táctiles
 * de 44 px o más. No sale en la ficha de un artefacto, que ya tiene abajo su
 * barra de compra.
 */
export function MobileNav() {
  const t = useTranslations("mobileNav");
  const pathname = usePathname();
  if (pathname.startsWith("/a/")) return null;
  return (
    <nav
      aria-label={t("label")}
      className="bg-background/95 fixed inset-x-0 bottom-0 z-40 border-t pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
    >
      <ul className="mx-auto grid max-w-md grid-cols-4">
        {ITEMS.map(({ href, key, icon: Icon }) => {
          const active = isActive(pathname, href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-14 flex-col items-center justify-center gap-1 text-xs font-medium ${
                  active ? "text-foreground" : "text-muted-foreground"
                }`}
              >
                <Icon className="size-5" aria-hidden />
                {t(key)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Hueco al final de la página para que la barra no tape el pie. */
export function MobileNavSpacer() {
  return <div className="h-16 md:hidden" aria-hidden />;
}
