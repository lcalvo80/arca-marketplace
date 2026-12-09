import type { Metadata } from "next";
import { Link } from "@/i18n/navigation";
import { AdminPage, Notice, dateTime } from "@/components/admin/admin-page";
import { EmptyState } from "@/components/marketplace/empty-state";
import { Badge } from "@/components/ui/badge";
import { getReviewQueue } from "@/lib/admin/queries";
import { requireStaff } from "@/lib/supabase/session";

export const metadata: Metadata = {
  title: "Revisión",
  robots: { index: false },
};

const DONE: Record<string, string> = {
  aprobado: "Artefacto aprobado y publicado.",
  rechazado: "Artefacto rechazado. El creador verá el motivo en su panel.",
  "version-aprobada": "Versión aprobada: ya es la que reciben los compradores.",
  "version-rechazada":
    "Versión rechazada. El artefacto sigue a la venta con la versión anterior.",
};

export default function ReviewQueuePage({
  searchParams,
}: PageProps<"/[locale]/admin">) {
  return (
    <AdminPage
      title="Cola de revisión"
      description="Artefactos nuevos y versiones nuevas, del más antiguo al más reciente."
    >
      <Queue searchParams={searchParams} />
    </AdminPage>
  );
}

async function Queue({
  searchParams,
}: Pick<PageProps<"/[locale]/admin">, "searchParams">) {
  await requireStaff("/admin", "moderator");
  const { revisado } = await searchParams;
  const queue = await getReviewQueue();
  return (
    <div className="space-y-6">
      {typeof revisado === "string" && DONE[revisado] ? (
        <Notice>{DONE[revisado]}</Notice>
      ) : null}
      {queue.length === 0 ? (
        <EmptyState
          title="No hay nada pendiente"
          description="Cuando un creador envíe algo a revisión, aparecerá aquí."
        />
      ) : (
        <ul className="divide-y rounded-2xl border">
          {queue.map((item) => (
            <li
              key={`${item.kind}-${item.artifactId}`}
              className="flex flex-wrap items-center justify-between gap-3 p-4"
            >
              <div className="space-y-1">
                <Link
                  href={`/admin/revision/${item.artifactId}`}
                  className="font-medium hover:underline"
                >
                  {item.title}
                </Link>
                <p className="text-muted-foreground text-sm">
                  @{item.creator} ·{" "}
                  {item.version ? `versión ${item.version} · ` : ""}
                  enviado el {dateTime.format(new Date(item.submittedAt))}
                </p>
              </div>
              <Badge
                variant={item.kind === "artifact" ? "secondary" : "outline"}
              >
                {item.kind === "artifact" ? "Artefacto" : "Versión nueva"}
              </Badge>
              {item.quarantined ? (
                <Badge variant="destructive">En cuarentena</Badge>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
