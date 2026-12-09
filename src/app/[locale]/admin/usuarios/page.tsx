import type { Metadata } from "next";
import { Link } from "@/i18n/navigation";
import { AdminPage, dateTime } from "@/components/admin/admin-page";
import { EmptyState } from "@/components/marketplace/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getSettings, listUsers } from "@/lib/admin/queries";
import { formatBps } from "@/lib/fees";
import { requireUser } from "@/lib/supabase/session";
import { SuspensionForm, UserForm } from "./user-form";

export const metadata: Metadata = {
  title: "Usuarios",
  robots: { index: false },
};

const ROLE = {
  buyer: "Comprador",
  creator: "Creador",
  admin: "Admin",
} as const;

export default function UsersPage({
  searchParams,
}: PageProps<"/[locale]/admin/usuarios">) {
  return (
    <AdminPage
      title="Usuarios"
      description="Comisión propia por creador y bloqueo. Un usuario bloqueado no puede publicar, editar, reseñar ni reportar. Lo que ya tenga publicado sigue a la venta."
    >
      <Users searchParams={searchParams} />
    </AdminPage>
  );
}

async function Users({
  searchParams,
}: Pick<PageProps<"/[locale]/admin/usuarios">, "searchParams">) {
  const me = await requireUser("/admin/usuarios", ["admin"]);
  const { q } = await searchParams;
  const search = typeof q === "string" ? q.trim().slice(0, 60) : "";
  const [users, settings] = await Promise.all([
    listUsers(search),
    getSettings(),
  ]);
  return (
    <div className="space-y-6">
      <form role="search" className="flex max-w-md gap-2">
        <label htmlFor="q" className="sr-only">
          Buscar por usuario o nombre
        </label>
        <Input
          id="q"
          name="q"
          defaultValue={search}
          placeholder="Buscar por usuario o nombre"
        />
        <Button type="submit" variant="outline">
          Buscar
        </Button>
      </form>
      <p className="text-muted-foreground text-sm">
        Comisión general: {formatBps(settings.default_fee_bps)} · fundadores:{" "}
        {formatBps(settings.founding_fee_bps)}. Deja la comisión propia vacía
        para usar la que le corresponda.
      </p>
      {users.length === 0 ? (
        <EmptyState
          title="Sin resultados"
          description="Prueba con otro nombre de usuario."
        />
      ) : (
        <ul className="divide-y rounded-2xl border">
          {users.map((u) => (
            <li key={u.id} className="space-y-3 p-4">
              <div className="flex flex-wrap items-center gap-2">
                {u.role === "buyer" ? (
                  <span className="font-medium">@{u.username}</span>
                ) : (
                  <Link
                    href={`/c/${u.username}`}
                    className="font-medium hover:underline"
                  >
                    @{u.username}
                  </Link>
                )}
                {u.display_name ? (
                  <span className="text-muted-foreground">
                    {u.display_name}
                  </span>
                ) : null}
                <Badge variant="outline">{ROLE[u.role]}</Badge>
                {u.is_founding_creator ? (
                  <Badge variant="secondary">Fundador</Badge>
                ) : null}
                {u.closed_at ? (
                  <Badge variant="secondary">Cerrada</Badge>
                ) : u.blocked_at ? (
                  <Badge variant="destructive">Suspendida</Badge>
                ) : null}
              </div>
              <p className="text-muted-foreground text-xs">
                Alta el {dateTime.format(new Date(u.created_at))} ·{" "}
                {u.artifact_count} artefacto(s)
                {u.role === "creator" && !u.creator_agreement_at
                  ? " · sin acuerdo de creador"
                  : ""}
              </p>
              <UserForm
                target={u.id}
                feeBps={u.custom_fee_bps}
                blocked={Boolean(u.blocked_at)}
              />
              {u.role !== "admin" && u.id !== me.id && !u.closed_at ? (
                <details>
                  <summary className="cursor-pointer text-sm">
                    {u.blocked_at ? "Suspensión" : "Suspender"}
                  </summary>
                  <div className="mt-2">
                    <SuspensionForm
                      target={u.id}
                      reason={u.blocked_at ? (u.suspension_reason ?? "") : null}
                    />
                  </div>
                </details>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
