import { CheckIcon } from "lucide-react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { PageShell, PageSkeleton } from "@/components/layout/page-shell";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { requireUser } from "@/lib/supabase/session";
import { becomeCreator } from "./actions";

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
  if (user.role !== "buyer") redirect("/dashboard");
  const { error } = await searchParams;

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
      <p className="text-muted-foreground text-sm">
        El acuerdo de creador y la conexión de cobros llegarán antes de abrir
        las ventas.
      </p>
      {error ? (
        <p role="alert" className="text-destructive text-sm">
          No hemos podido activar tu cuenta de creador. Inténtalo de nuevo.
        </p>
      ) : null}
      <form action={becomeCreator}>
        <Button type="submit" variant="signal" size="lg">
          Activar mi cuenta de creador
        </Button>
      </form>
    </section>
  );
}
