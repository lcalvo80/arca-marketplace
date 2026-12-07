import type { ArtifactSummary } from "@/lib/catalog/queries";
import { cn } from "@/lib/utils";
import { ArtifactCard, type ArtifactCardData } from "./artifact-card";

export function toCardData(a: ArtifactSummary): ArtifactCardData {
  return {
    href: `/a/${a.slug}`,
    title: a.title,
    tagline: a.tagline,
    category: a.categoryName ?? "Sin categoría",
    creatorName: a.creatorName,
    priceCents: a.priceCents,
    currency: a.currency,
    rating: a.ratingCount > 0 ? a.rating : undefined,
    ratingCount: a.ratingCount > 0 ? a.ratingCount : undefined,
    coverSrc: a.coverUrl,
    coverAlt: a.coverUrl ? `Portada de ${a.title}` : undefined,
  };
}

/** Rejilla de tarjetas. Como lista para que los lectores de pantalla anuncien cuántas hay. */
export function ArtifactGrid({
  items,
  className,
}: {
  items: ArtifactSummary[];
  className?: string;
}) {
  return (
    <ul className={cn("grid gap-4 sm:grid-cols-2 lg:grid-cols-3", className)}>
      {items.map((a) => (
        <li key={a.id} className="flex">
          <ArtifactCard data={toCardData(a)} className="w-full" />
        </li>
      ))}
    </ul>
  );
}
