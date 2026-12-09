import type { Metadata } from "next";
import { AdminPage, Notice } from "@/components/admin/admin-page";
import { getCompatSettings, listCompatTargets } from "@/lib/admin/queries";
import { requireStaff } from "@/lib/supabase/session";
import { CompatSettingsForm, TargetForm } from "./forms";

export const metadata: Metadata = {
  title: "Compatibilidad",
  robots: { index: false },
};

export default function CompatibilityPage({
  searchParams,
}: PageProps<"/[locale]/admin/compatibilidad">) {
  return (
    <AdminPage
      title="Compatibilidad"
      description="Las combinaciones de cliente y plan de Claude en las que se prueba cada versión (POR-02). La ficha solo marca como compatible lo probado y vigente."
    >
      <Compatibility searchParams={searchParams} />
    </AdminPage>
  );
}

async function Compatibility({
  searchParams,
}: Pick<PageProps<"/[locale]/admin/compatibilidad">, "searchParams">) {
  await requireStaff("/admin/compatibilidad", "moderator");
  const [targets, settings, params] = await Promise.all([
    listCompatTargets(),
    getCompatSettings(),
    searchParams,
  ]);
  const nextOrder =
    targets.reduce((max, t) => Math.max(max, t.sort_order), 0) + 1;
  return (
    <div className="space-y-10">
      {params.creada ? <Notice>Combinación añadida.</Notice> : null}

      <section className="space-y-4">
        <h2 className="text-xl font-semibold">Combinaciones</h2>
        {targets.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            Aún no hay combinaciones. Según la decisión D02 se prueban Claude.ai
            web y Claude Code, en los planes Free y Pro. Sin combinaciones,
            ninguna ficha muestra «compatible».
          </p>
        ) : (
          <ul className="divide-y rounded-2xl border">
            {targets.map((t) => (
              <li key={t.id} className="p-4">
                <TargetForm
                  values={{
                    id: t.id,
                    client: t.client,
                    plan: t.plan,
                    importMode: t.import_mode,
                    active: t.active,
                    sortOrder: t.sort_order,
                  }}
                />
              </li>
            ))}
          </ul>
        )}
        <div className="bg-card space-y-3 rounded-2xl border p-4">
          <h3 className="font-medium">Nueva combinación</h3>
          <TargetForm
            values={{
              id: null,
              client: "",
              plan: "",
              importMode: "",
              active: true,
              sortOrder: nextOrder,
            }}
          />
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold">Reglas</h2>
        <CompatSettingsForm
          maxAgeDays={settings.compat_max_age_days}
          requiredForSale={settings.compat_required_for_sale}
        />
      </section>
    </div>
  );
}
