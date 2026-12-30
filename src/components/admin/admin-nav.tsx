"use client";

import { Link } from "@/i18n/navigation";
import { usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

type NavLink = { href: string; label: string };

export function AdminNav({ links }: { links: readonly NavLink[] }) {
  return <AdminNavLinks links={links} pathname={usePathname()} />;
}

/**
 * Sin ruta (mientras carga) se muestran los enlaces sin marcar ninguno. Cada
 * persona ve solo las áreas de sus roles (PRO-05).
 */
export function AdminNavLinks({
  links,
  pathname,
}: {
  links: readonly NavLink[];
  pathname: string | null;
}) {
  return (
    <nav aria-label="Administración" className="-mx-1 overflow-x-auto">
      <ul className="flex gap-1 px-1 pb-1 lg:flex-wrap">
        {links.map((l) => {
          const active =
            pathname !== null &&
            (l.href === "/admin"
              ? pathname === "/admin" || pathname.startsWith("/admin/revision")
              : pathname.startsWith(l.href));
          return (
            <li key={l.href}>
              <Link
                href={l.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "block rounded-full border px-4 py-1.5 text-sm whitespace-nowrap",
                  active
                    ? "border-ring bg-card font-medium"
                    : "text-muted-foreground hover:bg-muted border-transparent",
                )}
              >
                {l.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
