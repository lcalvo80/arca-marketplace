"use client";

import { Link } from "@/i18n/navigation";
import { usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/admin", label: "Revisión" },
  { href: "/admin/reportes", label: "Reportes" },
  { href: "/admin/soporte", label: "Soporte" },
  { href: "/admin/usuarios", label: "Usuarios" },
  { href: "/admin/pedidos", label: "Pedidos" },
  { href: "/admin/categorias", label: "Categorías" },
  { href: "/admin/destacados", label: "Destacados" },
  { href: "/admin/compatibilidad", label: "Compatibilidad" },
  { href: "/admin/ajustes", label: "Ajustes" },
  { href: "/admin/auditoria", label: "Auditoría" },
] as const;

export function AdminNav() {
  return <AdminNavLinks pathname={usePathname()} />;
}

/** Sin ruta (mientras carga) se muestran los enlaces sin marcar ninguno. */
export function AdminNavLinks({ pathname }: { pathname: string | null }) {
  return (
    <nav aria-label="Administración" className="-mx-1 overflow-x-auto">
      <ul className="flex gap-1 px-1 pb-1">
        {LINKS.map((l) => {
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
