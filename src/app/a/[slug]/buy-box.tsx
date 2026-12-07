import { ShieldCheckIcon } from "lucide-react";
import { PriceTag } from "@/components/marketplace/price-tag";
import { Button } from "@/components/ui/button";
import type { ArtifactDetail } from "@/lib/catalog/queries";
import { LICENSE_LABELS } from "@/lib/catalog/filters";

/**
 * Caja de compra. El pago (Stripe) y «Conseguir gratis» llegan en la Fase 5;
 * hasta entonces el botón se muestra desactivado y lo explica.
 */
export function BuyBox({ artifact }: { artifact: ArtifactDetail }) {
  const free = artifact.priceCents === 0;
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
      <Button size="lg" className="w-full" disabled aria-describedby="buy-soon">
        {free ? "Conseguir gratis" : "Comprar"}
      </Button>
      <p id="buy-soon" className="text-muted-foreground text-sm">
        Las {free ? "descargas" : "compras"} se abren muy pronto. Mientras
        tanto, pruébalo en la vista previa.
      </p>
      <ul className="text-muted-foreground space-y-2 text-sm">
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

/** Barra fija inferior en móvil, para que el botón de compra esté siempre a mano. */
export function MobileBuyBar({ artifact }: { artifact: ArtifactDetail }) {
  const free = artifact.priceCents === 0;
  return (
    <div className="bg-background/95 fixed inset-x-0 bottom-0 z-30 border-t px-4 py-3 backdrop-blur-md lg:hidden">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
        <PriceTag
          amountCents={artifact.priceCents}
          currency={artifact.currency}
          size="lg"
        />
        <Button disabled aria-describedby="buy-soon-mobile">
          {free ? "Conseguir gratis" : "Comprar"}
        </Button>
        <span id="buy-soon-mobile" className="sr-only">
          Disponible muy pronto
        </span>
      </div>
    </div>
  );
}
