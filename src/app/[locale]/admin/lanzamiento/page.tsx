import type { Metadata } from "next";
import { AdminPage, Notice, dateTime } from "@/components/admin/admin-page";
import { Badge } from "@/components/ui/badge";
import { getLaunch } from "@/lib/admin/queries";
import { checkoutEnabled } from "@/lib/stripe/config";
import { requireStaff } from "@/lib/supabase/session";
import { InviteForm, PilotForm, RemoveInviteForm, SalesForm } from "./forms";

export const metadata: Metadata = {
  title: "Ventas y piloto",
  robots: { index: false },
};

export default function LaunchPage() {
  return (
    <AdminPage
      title="Ventas y piloto"
      description="Detén las ventas si algo va mal y decide quién puede participar. Los cambios son inmediatos."
    >
      <Launch />
    </AdminPage>
  );
}

async function Launch() {
  await requireStaff("/admin/lanzamiento", "admin");
  const { salesPaused, pilotOnly, invites } = await getLaunch();
  const checkout = checkoutEnabled();
  return (
    <div className="space-y-10">
      <section className="space-y-4">
        <h2 className="flex flex-wrap items-center gap-2 text-xl font-semibold">
          Ventas
          <Badge
            variant={
              salesPaused ? "destructive" : checkout ? "secondary" : "outline"
            }
          >
            {salesPaused ? "Detenidas" : checkout ? "Abiertas" : "Sin activar"}
          </Badge>
        </h2>
        {checkout ? null : (
          <Notice>
            Los pagos no están activados en esta web (falta CHECKOUT_ENABLED o
            alguna clave de Stripe en Vercel), así que nadie puede comprar
            productos de pago aunque aquí no estén detenidos.
          </Notice>
        )}
        <p className="text-muted-foreground text-sm">
          Al detenerlas, nadie puede empezar una compra de pago. Lo ya comprado
          se sigue descargando, lo gratuito se sigue consiguiendo, y las
          devoluciones y el soporte siguen funcionando. Quien ya tuviera abierta
          la página de pago de Stripe puede terminar su compra.
        </p>
        <SalesForm key={String(salesPaused)} paused={salesPaused} />
      </section>

      <section className="space-y-4">
        <h2 className="flex flex-wrap items-center gap-2 text-xl font-semibold">
          Quién puede participar
          <Badge variant={pilotOnly ? "default" : "secondary"}>
            {pilotOnly ? "Solo personas invitadas" : "Abierto a todos"}
          </Badge>
        </h2>
        <p className="text-muted-foreground text-sm">
          Con el piloto cerrado, solo las personas invitadas compran, consiguen
          productos gratuitos o se hacen creadoras. El catálogo se sigue viendo,
          y quien ya compró o ya era creador conserva lo suyo. El equipo interno
          entra siempre.
        </p>
        {!pilotOnly && invites.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            Invita antes a las personas del piloto: si lo cierras con la lista
            vacía, solo entra el equipo.
          </p>
        ) : null}
        <PilotForm key={String(pilotOnly)} enabled={pilotOnly} />
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold">
          Personas invitadas ({invites.length})
        </h2>
        <InviteForm />
        {invites.length > 0 ? (
          <ul className="divide-y rounded-2xl border">
            {invites.map((i) => (
              <li
                key={i.email}
                className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm"
              >
                <div className="min-w-0 space-y-1">
                  <p className="font-medium break-all">{i.email}</p>
                  <p className="text-muted-foreground text-xs">
                    {i.as_creator ? "Compra y vende" : "Solo compra"} ·{" "}
                    {i.username
                      ? `ya tiene cuenta (@${i.username})`
                      : "aún sin cuenta"}{" "}
                    · invitada el {dateTime.format(new Date(i.created_at))}
                  </p>
                </div>
                <RemoveInviteForm email={i.email} />
              </li>
            ))}
          </ul>
        ) : null}
      </section>
    </div>
  );
}
