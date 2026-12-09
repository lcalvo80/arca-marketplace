import type { Metadata } from "next";
import { AdminPage } from "@/components/admin/admin-page";
import { getSettings } from "@/lib/admin/queries";
import { requireStaff } from "@/lib/supabase/session";
import { Link } from "@/i18n/navigation";
import { sentryDsn } from "@/lib/observability/config";
import { AlertTestForm } from "./alert-test-form";
import { StaffMfaForm } from "./mfa-form";
import { SettingsForm } from "./settings-form";
import { UpdatesForm } from "./updates-form";

export const metadata: Metadata = {
  title: "Ajustes",
  robots: { index: false },
};

export default function SettingsPage() {
  return (
    <AdminPage
      title="Ajustes"
      description="Comisiones, actualizaciones incluidas, seguridad del equipo y alertas. Los cambios valen para las ventas nuevas, no para las ya hechas."
    >
      <Settings />
    </AdminPage>
  );
}

async function Settings() {
  await requireStaff("/admin/ajustes", "admin");
  const s = await getSettings();
  return (
    <div className="space-y-10">
      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Comisiones</h2>
        <SettingsForm
          defaultFee={s.default_fee_bps}
          foundingFee={s.founding_fee_bps}
        />
        <p className="text-muted-foreground text-sm">
          Programa de fundadores: {s.founding_creator_limit} plazas
          {s.founding_until
            ? `, hasta el ${new Intl.DateTimeFormat("es-ES", { dateStyle: "long" }).format(new Date(s.founding_until))}`
            : ""}
          . Una comisión propia de un creador (en Usuarios) tiene prioridad
          sobre estas.
        </p>
      </section>
      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Actualizaciones incluidas</h2>
        <UpdatesForm windowDays={s.updates_window_days} />
      </section>
      <section className="space-y-4">
        <h2 className="text-lg font-semibold">
          Verificación en dos pasos del equipo
        </h2>
        <p className="text-muted-foreground text-sm">
          Antes de exigirla, actívala en tu cuenta (
          <Link href="/account/seguridad" className="text-link underline">
            Seguridad
          </Link>
          ) y entra con ella: si no, no te deja activarla, para que no te quedes
          fuera. Con ella exigida, quien no la tenga no entra en la
          administración.
        </p>
        <StaffMfaForm
          key={String(s.staff_mfa_required)}
          required={s.staff_mfa_required}
        />
      </section>
      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Alertas de errores</h2>
        <p className="text-muted-foreground text-sm">
          {sentryDsn()
            ? "Sentry está activo. Envía un error de prueba para comprobar que te llega el aviso por correo (ver la guía «Activar Sentry y PostHog»)."
            : "Sentry no está activo: falta NEXT_PUBLIC_SENTRY_DSN en Vercel. Sin él, los errores solo quedan en el registro de Vercel."}
        </p>
        {sentryDsn() ? <AlertTestForm /> : null}
      </section>
    </div>
  );
}
