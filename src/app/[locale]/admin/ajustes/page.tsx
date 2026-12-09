import type { Metadata } from "next";
import { AdminPage } from "@/components/admin/admin-page";
import { getSettings } from "@/lib/admin/queries";
import { requireUser } from "@/lib/supabase/session";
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
      description="Comisiones y actualizaciones incluidas. Los cambios valen para las ventas nuevas, no para las ya hechas."
    >
      <Settings />
    </AdminPage>
  );
}

async function Settings() {
  await requireUser("/admin/ajustes", ["admin"]);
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
    </div>
  );
}
