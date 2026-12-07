import Image from "next/image";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Badge } from "@/components/ui/badge";
import type { Currency } from "@/lib/format";
import { cn } from "@/lib/utils";
import { PriceTag } from "./price-tag";
import { RatingStars } from "./rating-stars";

export type ArtifactCardData = {
  href: string;
  title: string;
  tagline: string;
  category: string;
  creatorName: string;
  priceCents: number;
  currency?: Currency;
  rating?: number;
  ratingCount?: number;
  coverSrc?: string;
  coverAlt?: string;
};

/** Tarjeta de artefacto para el catálogo. Toda la tarjeta es un enlace. */
export function ArtifactCard({
  data,
  className,
}: {
  data: ArtifactCardData;
  className?: string;
}) {
  const t = useTranslations("common");
  return (
    <Link
      href={data.href}
      className={cn(
        "group bg-card text-card-foreground shadow-soft ease-out-soft flex flex-col overflow-hidden rounded-2xl border transition duration-300",
        "hover:shadow-lift focus-visible:outline-ring motion-safe:hover:-translate-y-1",
        className,
      )}
    >
      <div className="bg-muted relative aspect-[16/10] overflow-hidden">
        {data.coverSrc ? (
          <Image
            src={data.coverSrc}
            alt={data.coverAlt ?? ""}
            fill
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="ease-out-soft object-cover transition duration-500 motion-safe:group-hover:scale-[1.03]"
          />
        ) : (
          <div className="bg-hero-grain absolute inset-0" aria-hidden />
        )}
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-3">
          <Badge variant="secondary">{data.category}</Badge>
          <PriceTag amountCents={data.priceCents} currency={data.currency} />
        </div>
        <div className="space-y-1">
          <h3 className="text-lg leading-snug font-semibold">{data.title}</h3>
          <p className="text-muted-foreground line-clamp-2 text-sm">
            {data.tagline}
          </p>
        </div>
        <div className="text-muted-foreground mt-auto flex items-center justify-between gap-2 text-sm">
          <span>{t("by", { name: data.creatorName })}</span>
          {data.rating !== undefined ? (
            <RatingStars rating={data.rating} count={data.ratingCount} />
          ) : null}
        </div>
      </div>
    </Link>
  );
}
