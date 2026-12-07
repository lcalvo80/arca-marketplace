import { CheckIcon } from "lucide-react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { PageShell, PageSkeleton } from "@/components/layout/page-shell";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { requireUser } from "@/lib/supabase/session";
import { createPublicClient } from "@/lib/supabase/public";
import { acceptCreatorAgreement } from "./actions";

export const metadata: Metadata = {
  title: "Hazte creador",
  robots: { index: false },
};

const points = [
  "Sube tus artefactos con versiones, instrucciones y vista previa en vivo.",
  "Tú pones el precio, o lo ofreces gratis.",
  "Cada artefacto pasa una revisión antes de publicarse.",
];

export default function BecomeCreatorPage({
  searchParams,
}: PageProps<"/onboarding/creador">) {
  return (
    <PageShell>
      <Suspense fallback={<PageSkeleton />}>
        <BecomeCreator searchParams={searchParams} />
      </Suspense>
    </PageShell>
  );
}

async function BecomeCreator({
  searchParams,
}: Pick<PageProps<"/onboarding/creador">, "searchParams">) {
  const user = await requireUser("/onboarding/creador");
  if (user.role === "admin" || user.creatorAgreementAccepted) {
    redirect("/dashboard");
  }
  const { error } = await searchParams;
  const fees = await getFees();

  return (
    <section className="mx-auto max-w-xl space-y-8">
      <div className="space-y-3">
        <h1 className="text-4xl font-semibold">{siteConfig.creatorTagline}</h1>
        <p className="text-muted-foreground text-lg">
          Convierte tu cuenta en cuenta de creador. Podrás seguir comprando
          igual que ahora.
        </p>
      </div>
      <ul className="space-y-3">
        {points.map((point) => (
          <li key={point} className="flex gap-3">
            <CheckIcon
              className="text-link mt-0.5 size-5 shrink-0"
              strokeWidth={1.5}
              aria-hidden
            />
            <span>{point}</span>
          </li>
        ))}
      </ul>
      <form action={acceptCreatorAgreement} className="space-y-6">
        <section
          aria-labelledby="acuerdo-title"
          className="bg-card space-y-3 rounded-2xl border p-6"
        >
          <h2 id="acuerdo-title" className="text-xl font-semibold">
            Acuerdo de creador
          </h2>
          <ul className="text-muted-foreground list-disc space-y-2 pl-5 text-sm">
            <li>Publico solo lo que he creado yo o tengo derecho a vender.</li>
            <li>
              No subo código dañino: nada que robe datos, mine criptomonedas o
              engañe a quien lo usa.
            </li>
            <li>
              Arca revisa cada artefacto y cada versión antes de publicarlos, y
              puede retirarlos si incumplen estas normas.
            </li>
            {fees ? (
              <li>
                Arca se queda una comisión del {formatBps(fees.default)} de cada
                venta.
                {fees.foundingLimit > 0
                  ? ` Los ${fees.foundingLimit} primeros creadores (Creadores Fundadores) pagan un ${formatBps(fees.founding)} durante ${fees.foundingDays} días.`
                  : null}
              </li>
            ) : null}
          </ul>
          <p className="text-muted-foreground text-xs">
            Esto es un resumen. El texto legal completo y la conexión de cobros
            llegarán antes de abrir las ventas.
          </p>
          <label className="flex items-start gap-3 pt-2">
            <input
              type="checkbox"
              name="agreement"
              required
              className="accent-primary mt-1 size-4"
            />
            <span className="text-sm font-medium">
              He leído y acepto el acuerdo de creador.
            </span>
          </label>
        </section>
        {error ? (
          <p role="alert" className="text-destructive text-sm">
            {error === "agreement"
              ? "Para continuar, acepta el acuerdo de creador."
              : "No hemos podido activar tu cuenta de creador. Inténtalo de nuevo."}
          </p>
        ) : null}
        <Button type="submit" variant="signal" size="lg">
          {user.role === "buyer"
            ? "Activar mi cuenta de creador"
            : "Aceptar y continuar"}
        </Button>
      </form>
    </section>
  );
}

function formatBps(bps: number): string {
  return `${new Intl.NumberFormat("es-ES", { maximumFractionDigits: 2 }).format(bps / 100)} %`;
}

async function getFees() {
  const supabase = createPublicClient();
  if (!supabase) return null;
  const { data } = await supabase
    .from("platform_settings")
    .select(
      "default_fee_bps, founding_fee_bps, founding_period_days, founding_creator_limit",
    )
    .maybeSingle();
  if (!data) return null;
  return {
    default: data.default_fee_bps,
    founding: data.founding_fee_bps,
    foundingDays: data.founding_period_days,
    foundingLimit: data.founding_creator_limit,
  };
}
