import type { Metadata } from "next";
import { AdminPage, dateTime } from "@/components/admin/admin-page";
import { EmptyState } from "@/components/marketplace/empty-state";
import { getAuditLog } from "@/lib/admin/queries";
import { requireUser } from "@/lib/supabase/session";

export const metadata: Metadata = {
  title: "Auditoría",
  robots: { index: false },
};

export default function AuditPage() {
  return (
    <AdminPage
      title="Auditoría"
      description="Las últimas 100 acciones de administración. No se pueden borrar ni editar."
    >
      <Audit />
    </AdminPage>
  );
}

async function Audit() {
  await requireUser("/admin/auditoria", ["admin"]);
  const rows = await getAuditLog(100);
  if (rows.length === 0)
    return (
      <EmptyState
        title="Sin acciones todavía"
        description="Cada decisión del admin quedará registrada aquí."
      />
    );
  return (
    <div className="overflow-x-auto rounded-2xl border">
      <table className="w-full text-sm">
        <caption className="sr-only">Registro de auditoría</caption>
        <thead className="bg-muted/50 text-left">
          <tr>
            <th scope="col" className="px-4 py-3 font-medium">
              Fecha
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Quién
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Acción
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Sobre
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Detalles
            </th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {rows.map((r) => (
            <tr key={r.id} className="align-top">
              <td className="px-4 py-3 whitespace-nowrap tabular-nums">
                {dateTime.format(new Date(r.createdAt))}
              </td>
              <td className="px-4 py-3">
                {r.actor ? `@${r.actor}` : "Sistema"}
              </td>
              <td className="px-4 py-3 font-mono text-xs">{r.action}</td>
              <td className="px-4 py-3 font-mono text-xs break-all">
                {r.entity}
                {r.entityId ? ` ${r.entityId}` : ""}
              </td>
              <td className="px-4 py-3">
                <code className="text-muted-foreground block max-w-md text-xs break-all whitespace-pre-wrap">
                  {JSON.stringify(r.metadata)}
                </code>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
