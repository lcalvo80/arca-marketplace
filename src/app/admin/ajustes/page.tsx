import type { Metadata } from "next";
import { AdminPage } from "@/components/admin/admin-page";
import { getSettings } from "@/lib/admin/queries";
import { requireUser } from "@/lib/supabase/session";
import { SettingsForm } from "./settings-form";

export const metadata: Metadata = {
  title: "Comisiones",
  robots: { index: false },
};

export default function SettingsPage() {
  return (
    <AdminPage
      title="Comisiones"
      description="Lo que Arca se queda de cada venta. Los cambios valen para las ventas nuevas, no para las ya hechas."
    >
      <Settings />
    </AdminPage>
  );
}

async function Settings() {
  await requireUser("/admin/ajustes", ["admin"]);
  const s = await getSettings();
  return (
    <div className="space-y-4">
      <SettingsForm
        defaultFee={s.default_fee_bps}
        foundingFee={s.founding_fee_bps}
      />
      <p className="text-muted-foreground text-sm">
        Programa de fundadores: {s.founding_creator_limit} plazas
        {s.founding_until
          ? `, hasta el ${new Intl.DateTimeFormat("es-ES", { dateStyle: "long" }).format(new Date(s.founding_until))}`
          : ""}
        . Una comisión propia de un creador (en Usuarios) tiene prioridad sobre
        estas.
      </p>
    </div>
  );
}
