import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { PageShell, PageSkeleton } from "@/components/layout/page-shell";
import { PriceTag } from "@/components/marketplace/price-tag";
import { Button } from "@/components/ui/button";
import { LICENSE_LABELS } from "@/lib/catalog/filters";
import { getArtifact } from "@/lib/catalog/queries";
import { getBuyState } from "@/lib/purchase/state";
import { requireUser } from "@/lib/supabase/session";
import { CheckoutForm } from "./checkout-form";

export const metadata: Metadata = {
  title: "Confirmar compra",
  robots: { index: false },
};

export default function BuyPage({ params }: PageProps<"/comprar/[slug]">) {
  return (
    <PageShell>
      <Suspense fallback={<PageSkeleton />}>
        <Confirm params={params} />
      </Suspense>
    </PageShell>
  );
}

async function Confirm({
  params,
}: {
  params: PageProps<"/comprar/[slug]">["params"];
}) {
  const { slug } = await params;
  await requireUser(`/comprar/${slug}`);
  const a = await getArtifact(slug);
  if (!a) notFound();
  const state = await getBuyState(a.id, a.creatorUsername, a.priceCents);
  if (state === "free") redirect(`/a/${a.slug}`);

  return (
    <section className="mx-auto max-w-lg space-y-8">
      <header className="space-y-2">
        <p className="text-muted-foreground text-sm">
          <Link
            href={`/a/${a.slug}`}
            className="underline-offset-4 hover:underline"
          >
            ← Volver al artefacto
          </Link>
        </p>
        <h1 className="text-4xl font-semibold">Confirmar compra</h1>
      </header>

      <div className="bg-card shadow-soft space-y-4 rounded-2xl border p-5">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0 space-y-1">
            <p className="font-medium">{a.title}</p>
            <p className="text-muted-foreground text-sm">
              por {a.creatorName} · {LICENSE_LABELS[a.license]}
            </p>
          </div>
          <PriceTag
            amountCents={a.priceCents}
            currency={a.currency}
            size="lg"
          />
        </div>
        <p className="text-muted-foreground text-sm">
          IVA incluido. Si tu empresa tiene NIF europeo, puedes añadirlo en el
          pago.
        </p>
      </div>

      {state === "buy" ? (
        <div className="space-y-6">
          <CheckoutForm artifactId={a.id} slug={a.slug} />
          <ul className="text-muted-foreground space-y-2 text-sm">
            <li>
              Pagas con Stripe: tarjeta, Apple Pay, Google Pay o Link. Arca no
              ve tu tarjeta.
            </li>
            <li>
              Si el artefacto no funciona por un fallo técnico que no podamos
              resolver, te devolvemos el dinero.
            </li>
          </ul>
        </div>
      ) : (
        <div className="space-y-4">
          <p role="status" className="bg-muted rounded-xl border p-4 text-sm">
            {state === "owned"
              ? "Ya tienes este artefacto. Está en tu biblioteca."
              : state === "owner"
                ? "Es tu artefacto: no puedes comprarlo."
                : "Las compras se abren muy pronto. Mientras tanto, pruébalo en la vista previa."}
          </p>
          <Button asChild variant="outline">
            <Link href={state === "owned" ? "/library" : `/a/${a.slug}`}>
              {state === "owned" ? "Ir a mi biblioteca" : "Volver al artefacto"}
            </Link>
          </Button>
        </div>
      )}
    </section>
  );
}
