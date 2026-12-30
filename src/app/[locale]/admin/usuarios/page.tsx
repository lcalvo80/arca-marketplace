import type { Metadata } from "next";
import { Link } from "@/i18n/navigation";
import { AdminPage, dateTime } from "@/components/admin/admin-page";
import { EmptyState } from "@/components/marketplace/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SubmitButton } from "@/components/ui/submit-button";
import { Input } from "@/components/ui/input";
import { getSettings, listStaff, listUsers } from "@/lib/admin/queries";
import { revokeStaff } from "@/app/[locale]/admin/actions";
import { STAFF_ROLE_LABEL } from "@/lib/auth/staff";
import { formatBps } from "@/lib/fees";
import { requireStaff } from "@/lib/supabase/session";
import { GrantStaffForm } from "./staff-form";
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
      description="Equipo interno, comisión propia por creador y bloqueo. Un usuario bloqueado no puede publicar, editar, reseñar ni reportar. Lo que ya tenga publicado sigue a la venta."
    >
      <Users searchParams={searchParams} />
    </AdminPage>
  );
}

async function Users({
  searchParams,
}: Pick<PageProps<"/[locale]/admin/usuarios">, "searchParams">) {
  const me = await requireStaff("/admin/usuarios", "admin");
  const { q } = await searchParams;
  const search = typeof q === "string" ? q.trim().slice(0, 60) : "";
  const [users, settings, staff] = await Promise.all([
    listUsers(search),
    getSettings(),
    listStaff(),
  ]);
  return (
    <div className="space-y-6">
      <section
        aria-labelledby="equipo"
        className="bg-card space-y-4 rounded-2xl border p-6"
      >
        <div className="space-y-1">
          <h2 id="equipo" className="text-lg font-semibold">
            Equipo interno
          </h2>
          <p className="text-muted-foreground text-sm">
            Moderación revisa productos y reportes; soporte atiende casos;
            finanzas ve pedidos y reembolsos. Cada rol solo entra en su área y
            nadie revisa sus propios productos. No puedes cambiarte tus propios
            roles.
          </p>
        </div>
        {staff.length > 0 ? (
          <ul className="divide-y rounded-xl border">
            {staff.map((m) => (
              <li
                key={`${m.user_id}-${m.role}`}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm"
              >
                <span>
                  <span className="font-medium">@{m.username}</span>
                  {m.email ? (
                    <span className="text-muted-foreground"> · {m.email}</span>
                  ) : null}{" "}
                  <Badge variant="outline">{STAFF_ROLE_LABEL[m.role]}</Badge>
                  <span className="text-muted-foreground">
                    {" "}
                    ·{" "}
                    {m.expires_at
                      ? `caduca el ${dateTime.format(new Date(m.expires_at))}`
                      : "sin caducidad"}
                    {m.granted_by_name
                      ? ` · concedido por ${m.granted_by_name}`
                      : ""}
                  </span>
                </span>
                {m.user_id !== me.id ? (
                  <form action={revokeStaff}>
                    <input type="hidden" name="target" value={m.user_id} />
                    <input type="hidden" name="role" value={m.role} />
                    <SubmitButton variant="outline" size="sm">
                      Quitar
                    </SubmitButton>
                  </form>
                ) : null}
              </li>
            ))}
          </ul>
        ) : null}
        <GrantStaffForm />
      </section>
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
