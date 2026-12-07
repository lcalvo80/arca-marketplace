import {
  BadgeCheckIcon,
  CoinsIcon,
  RefreshCwIcon,
  RocketIcon,
  ShieldCheckIcon,
  UploadIcon,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageShell } from "@/components/layout/page-shell";
import { WaitlistForm } from "@/components/marketplace/waitlist-form";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { pickAttribution, withAttribution } from "@/lib/attribution";
import { formatBps } from "@/lib/fees";
import { getPublicFees } from "@/lib/growth/queries";

export const metadata: Metadata = {
  title: "Vende tus artefactos de IA",
  description:
    "Publica las apps, paneles y plantillas que creas con IA, pon tu precio y cobra cada venta. Arca se ocupa del pago, la entrega y las actualizaciones.",
  alternates: { canonical: "/creators" },
};

const BENEFITS = [
  {
    icon: CoinsIcon,
    title: "Tú pones el precio",
    text: "O lo ofreces gratis. Cobras cada venta a través de Stripe.",
  },
  {
    icon: ShieldCheckIcon,
    title: "Vista previa segura",
    text: "Si subes una demo, quien compra la prueba antes, en una vista aislada del resto de la web.",
  },
  {
    icon: RefreshCwIcon,
    title: "Versiones y avisos",
    text: "Sube mejoras cuando quieras. Quien lo compró recibe la versión nueva y, si lo pide, un aviso.",
  },
  {
    icon: BadgeCheckIcon,
    title: "Licencias claras",
    text: "Uso personal o comercial, con certificado de licencia para cada comprador.",
  },
] as const;

const STEPS = [
  {
    icon: UploadIcon,
    text: "Sube tu artefacto con portada, capturas e instrucciones.",
  },
  {
    icon: ShieldCheckIcon,
    text: "Lo revisamos (seguridad y que haga lo que dice).",
  },
  {
    icon: RocketIcon,
    text: "Se publica y te damos un kit para anunciarlo en redes.",
  },
] as const;

async function Fees() {
  const fees = await getPublicFees();
  if (!fees) return null;
  return (
    <section
      aria-labelledby="comision-title"
      className="space-y-3 rounded-2xl border p-6"
    >
      <h2 id="comision-title" className="text-2xl font-semibold">
        Comisión
      </h2>
      <p>
        Arca se queda el <strong>{formatBps(fees.default)}</strong> de cada
        venta (sobre el precio sin IVA). Sin cuotas ni permanencia.
      </p>
      {fees.foundingLimit > 0 ? (
        <p className="text-muted-foreground">
          Creadores Fundadores: los {fees.foundingLimit} primeros pagan un{" "}
          {formatBps(fees.founding)} durante {fees.foundingDays} días.
        </p>
      ) : null}
    </section>
  );
}

/** Botón de alta y lista de espera con la invitación (?ref=) de la URL. */
async function Join({
  searchParams,
}: Pick<PageProps<"/creators">, "searchParams">) {
  const attribution = pickAttribution(await searchParams);
  const start = attribution.ref
    ? withAttribution("/onboarding/creador", { ref: attribution.ref })
    : "/onboarding/creador";
  return (
    <div className="grid gap-8 md:grid-cols-2">
      <div className="space-y-3">
        <h2 className="text-2xl font-semibold">Empieza hoy</h2>
        <p className="text-muted-foreground">
          Crea tu cuenta, acepta el acuerdo del creador y sube tu primer
          artefacto.
        </p>
        <Button asChild variant="signal" size="lg">
          <Link href={start}>Empieza a vender</Link>
        </Button>
      </div>
      <div className="space-y-3">
        <h2 className="text-2xl font-semibold">¿Aún no es el momento?</h2>
        <p className="text-muted-foreground">
          Te avisamos cuando abramos al público.
        </p>
        <WaitlistForm
          source="creators"
          attribution={attribution}
          defaultRole="creator"
          tone="light"
        />
      </div>
    </div>
  );
}

export default function CreatorsPage({ searchParams }: PageProps<"/creators">) {
  return (
    <PageShell>
      <div className="mx-auto max-w-4xl space-y-14 py-6 sm:py-12">
        <header className="space-y-4">
          <h1 className="text-4xl font-semibold sm:text-5xl">
            {siteConfig.creatorTagline}
          </h1>
          <p className="text-muted-foreground max-w-2xl text-lg sm:text-xl">
            Publica lo que has creado con IA (apps, paneles, plantillas y
            herramientas), pon tu precio y cobra cada venta. Nosotros nos
            ocupamos del pago, la entrega y las actualizaciones.
          </p>
        </header>

        <section aria-labelledby="ventajas-title" className="space-y-6">
          <h2 id="ventajas-title" className="sr-only">
            Ventajas
          </h2>
          <ul className="grid gap-6 sm:grid-cols-2">
            {BENEFITS.map(({ icon: Icon, title, text }) => (
              <li key={title} className="space-y-2 rounded-2xl border p-6">
                <Icon
                  className="text-link size-6"
                  strokeWidth={1.5}
                  aria-hidden
                />
                <h3 className="text-lg font-semibold">{title}</h3>
                <p className="text-muted-foreground">{text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="pasos-title" className="space-y-6">
          <h2 id="pasos-title" className="text-2xl font-semibold">
            Cómo funciona
          </h2>
          <ol className="space-y-4">
            {STEPS.map(({ icon: Icon, text }, i) => (
              <li key={text} className="flex items-start gap-4">
                <span className="bg-muted flex size-10 shrink-0 items-center justify-center rounded-full font-mono">
                  {i + 1}
                </span>
                <span className="flex items-center gap-2 pt-2">
                  <Icon
                    className="text-muted-foreground size-5"
                    strokeWidth={1.5}
                    aria-hidden
                  />
                  {text}
                </span>
              </li>
            ))}
          </ol>
        </section>

        <Suspense fallback={null}>
          <Fees />
        </Suspense>

        <Suspense fallback={null}>
          <Join searchParams={searchParams} />
        </Suspense>

        <p className="text-muted-foreground text-sm">
          Lee el{" "}
          <Link href="/legal/acuerdo-creador" className="text-link underline">
            acuerdo del creador
          </Link>{" "}
          (borrador pendiente de revisión legal).
        </p>
      </div>
    </PageShell>
  );
}
