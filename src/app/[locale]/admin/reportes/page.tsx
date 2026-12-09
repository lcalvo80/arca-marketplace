import type { Metadata } from "next";
import { Link } from "@/i18n/navigation";
import { resolveReport } from "@/app/[locale]/admin/actions";
import { AdminPage, Notice, dateTime } from "@/components/admin/admin-page";
import { EmptyState } from "@/components/marketplace/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getReports } from "@/lib/admin/queries";
import { requireStaff } from "@/lib/supabase/session";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Reportes",
  robots: { index: false },
};

const STATUS = {
  open: "Abierto",
  reviewing: "En revisión",
  resolved: "Resuelto",
  dismissed: "Descartado",
} as const;

export default function ReportsPage({
  searchParams,
}: PageProps<"/[locale]/admin/reportes">) {
  return (
    <AdminPage
      title="Reportes"
      description="Avisos de la comunidad sobre artefactos."
    >
      <Reports searchParams={searchParams} />
    </AdminPage>
  );
}

async function Reports({
  searchParams,
}: Pick<PageProps<"/[locale]/admin/reportes">, "searchParams">) {
  await requireStaff("/admin/reportes", "moderator");
  const { ver, error } = await searchParams;
  const filter = ver === "todos" ? "all" : "open";
  const reports = await getReports(filter);
  return (
    <div className="space-y-6">
      {error ? (
        <Notice tone="error">
          No se ha podido cambiar el estado del reporte.
        </Notice>
      ) : null}
      <nav aria-label="Filtro" className="flex gap-2">
        {[
          ["open", "Abiertos", "/admin/reportes"],
          ["all", "Todos", "/admin/reportes?ver=todos"],
        ].map(([key, label, href]) => (
          <Link
            key={key}
            href={href}
            aria-current={key === filter ? "page" : undefined}
            className={cn(
              "rounded-full border px-4 py-1.5 text-sm",
              key === filter
                ? "border-ring bg-card font-medium"
                : "text-muted-foreground hover:bg-muted",
            )}
          >
            {label}
          </Link>
        ))}
      </nav>
      {reports.length === 0 ? (
        <EmptyState
          title="No hay reportes"
          description="Cuando alguien reporte un artefacto, aparecerá aquí."
        />
      ) : (
        <ul className="divide-y rounded-2xl border">
          {reports.map((r) => (
            <li key={r.id} className="space-y-3 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-medium">
                  {r.artifact ? (
                    <Link
                      href={`/admin/revision/${r.artifact.id}`}
                      className="hover:underline"
                    >
                      {r.artifact.title}
                    </Link>
                  ) : (
                    "Artefacto eliminado"
                  )}
                </p>
                <Badge
                  variant={r.status === "open" ? "destructive" : "outline"}
                >
                  {STATUS[r.status]}
                </Badge>
              </div>
              <p className="text-sm">
                <strong>{r.reason}</strong>
                {r.details ? ` — ${r.details}` : ""}
              </p>
              <p className="text-muted-foreground text-xs">
                {r.reporter ? `@${r.reporter}` : "Usuario eliminado"} ·{" "}
                {dateTime.format(new Date(r.createdAt))}
              </p>
              {r.status === "open" || r.status === "reviewing" ? (
                <form action={resolveReport} className="flex flex-wrap gap-2">
                  <input type="hidden" name="target" value={r.id} />
                  {r.status === "open" ? (
                    <Button
                      type="submit"
                      name="status"
                      value="reviewing"
                      variant="outline"
                      size="sm"
                    >
                      Marcar en revisión
                    </Button>
                  ) : null}
                  <Button
                    type="submit"
                    name="status"
                    value="resolved"
                    variant="outline"
                    size="sm"
                  >
                    Resuelto
                  </Button>
                  <Button
                    type="submit"
                    name="status"
                    value="dismissed"
                    variant="outline"
                    size="sm"
                  >
                    Descartar
                  </Button>
                </form>
              ) : null}
            </li>
          ))}
        </ul>
      )}
      <p className="text-muted-foreground text-sm">
        Para retirar un artefacto reportado, ábrelo y archívalo o recházalo.
        Para frenar a un creador, bloquéalo en Usuarios.
      </p>
    </div>
  );
}
