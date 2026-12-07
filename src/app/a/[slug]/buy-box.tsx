import { CheckIcon, ShieldCheckIcon } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { claimFree } from "@/app/_actions/purchase";
import { PriceTag } from "@/components/marketplace/price-tag";
import { Button } from "@/components/ui/button";
import { LICENSE_LABELS } from "@/lib/catalog/filters";
import type { ArtifactDetail } from "@/lib/catalog/queries";
import { getBuyState } from "@/lib/purchase/state";

type Size = "default" | "lg";

/** Botón mientras se comprueba la sesión: la página del artefacto se sirve desde caché. */
function Placeholder({
  artifact,
  size,
}: {
  artifact: ArtifactDetail;
  size: Size;
}) {
  return (
    <Button
      size={size}
      className={size === "lg" ? "w-full" : undefined}
      disabled
    >
      {artifact.priceCents === 0 ? "Conseguir gratis" : "Comprar"}
    </Button>
  );
}

/** Acción principal según quién mira: comprar, conseguir gratis o ir a lo que ya tiene. */
async function BuyAction({
  artifact,
  size,
  noteId,
}: {
  artifact: ArtifactDetail;
  size: Size;
  noteId: string;
}) {
  const state = await getBuyState(
    artifact.id,
    artifact.creatorUsername,
    artifact.priceCents,
  );
  const full = size === "lg" ? "w-full" : undefined;
  const compact = size !== "lg";

  switch (state) {
    case "owner":
      return (
        <>
          <Button asChild size={size} variant="outline" className={full}>
            <Link href="/dashboard">Es tuyo · Ver tu panel</Link>
          </Button>
          {compact ? null : (
            <p id={noteId} className="text-muted-foreground text-sm">
              Así ven tu artefacto los compradores.
            </p>
          )}
        </>
      );
    case "owned":
      return (
        <>
          <Button asChild size={size} variant="outline" className={full}>
            <Link href="/library">
              <CheckIcon aria-hidden />
              Ya es tuyo
            </Link>
          </Button>
          {compact ? null : (
            <p id={noteId} className="text-muted-foreground text-sm">
              Lo tienes en tu biblioteca.
            </p>
          )}
        </>
      );
    case "free":
      return (
        <form action={claimFree} className={full}>
          <input type="hidden" name="artifactId" value={artifact.id} />
          <input type="hidden" name="slug" value={artifact.slug} />
          <Button type="submit" size={size} className={full}>
            Conseguir gratis
          </Button>
        </form>
      );
    case "buy":
      return (
        <Button asChild size={size} className={full}>
          <Link href={`/comprar/${artifact.slug}`}>Comprar</Link>
        </Button>
      );
    case "soon":
      return (
        <>
          <Button
            size={size}
            className={full}
            disabled
            aria-describedby={noteId}
          >
            Comprar
          </Button>
          <p
            id={noteId}
            className={compact ? "sr-only" : "text-muted-foreground text-sm"}
          >
            Las compras se abren muy pronto. Mientras tanto, pruébalo en la
            vista previa.
          </p>
        </>
      );
  }
}

/** Caja de compra (escritorio). */
export function BuyBox({ artifact }: { artifact: ArtifactDetail }) {
  return (
    <div className="bg-card shadow-soft space-y-4 rounded-2xl border p-5">
      <div className="flex items-baseline justify-between gap-3">
        <PriceTag
          amountCents={artifact.priceCents}
          currency={artifact.currency}
          size="lg"
        />
        <span className="text-muted-foreground text-sm">
          {LICENSE_LABELS[artifact.license]}
        </span>
      </div>
      <Suspense fallback={<Placeholder artifact={artifact} size="lg" />}>
        <BuyAction artifact={artifact} size="lg" noteId="buy-note" />
      </Suspense>
      <ul className="text-muted-foreground space-y-2 text-sm">
        {artifact.priceCents > 0 ? (
          <li>IVA incluido. Pago seguro con Stripe.</li>
        ) : null}
        <li className="flex gap-2">
          <ShieldCheckIcon
            className="text-link size-4 shrink-0"
            strokeWidth={1.5}
            aria-hidden
          />
          Acceso para siempre y actualizaciones incluidas.
        </li>
      </ul>
    </div>
  );
}

/** Barra fija inferior en móvil, para que la acción principal esté siempre a mano. */
export function MobileBuyBar({ artifact }: { artifact: ArtifactDetail }) {
  return (
    <div className="bg-background/95 fixed inset-x-0 bottom-0 z-30 border-t px-4 py-3 backdrop-blur-md lg:hidden">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
        <PriceTag
          amountCents={artifact.priceCents}
          currency={artifact.currency}
          size="lg"
        />
        <Suspense fallback={<Placeholder artifact={artifact} size="default" />}>
          <BuyAction
            artifact={artifact}
            size="default"
            noteId="buy-note-mobile"
          />
        </Suspense>
      </div>
    </div>
  );
}
