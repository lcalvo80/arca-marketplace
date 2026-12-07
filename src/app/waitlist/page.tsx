import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageShell } from "@/components/layout/page-shell";
import { WaitlistForm } from "@/components/marketplace/waitlist-form";
import { siteConfig } from "@/config/site";
import { pickAttribution } from "@/lib/attribution";
import { getWaitlistCount } from "@/lib/growth/queries";

export const metadata: Metadata = {
  title: "Lista de espera",
  description:
    "Apúntate a la lista de espera de Arca y te avisamos cuando abramos al público.",
  alternates: { canonical: "/waitlist" },
};

const number = new Intl.NumberFormat("es-ES");

async function Counter() {
  const count = await getWaitlistCount();
  if (!count) return null;
  return (
    <p className="text-muted-foreground" aria-live="polite">
      Ya somos{" "}
      <strong className="text-foreground font-mono tabular-nums">
        {number.format(count)}
      </strong>{" "}
      {count === 1 ? "persona esperando" : "personas esperando"}.
    </p>
  );
}

/** Lee los UTM y el referido de la URL: por eso va dentro de <Suspense>. */
async function Form({
  searchParams,
}: Pick<PageProps<"/waitlist">, "searchParams">) {
  const attribution = pickAttribution(await searchParams);
  return (
    <WaitlistForm source="waitlist" attribution={attribution} tone="light" />
  );
}

export default function WaitlistPage({ searchParams }: PageProps<"/waitlist">) {
  return (
    <PageShell>
      <section className="mx-auto max-w-2xl space-y-6 py-8 sm:py-16">
        <h1 className="text-4xl font-semibold sm:text-5xl">
          {siteConfig.tagline}
        </h1>
        <p className="text-muted-foreground text-lg">
          Arca abre pronto al público. Déjanos tu correo y te avisamos el día
          del lanzamiento. Solo ese aviso: sin spam.
        </p>
        <Suspense fallback={null}>
          <Counter />
        </Suspense>
        <Suspense fallback={<WaitlistForm source="waitlist" tone="light" />}>
          <Form searchParams={searchParams} />
        </Suspense>
        <p className="text-muted-foreground text-xs">
          Usaremos tu correo solo para avisarte. Consulta la{" "}
          <Link href="/legal/privacidad" className="text-link underline">
            política de privacidad
          </Link>
          .
        </p>
      </section>
    </PageShell>
  );
}
