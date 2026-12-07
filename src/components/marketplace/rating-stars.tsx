import { StarIcon } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { formatRating, starFills } from "@/lib/format";
import { intlLocale, toLocale } from "@/lib/i18n/locale";
import { cn } from "@/lib/utils";

type RatingStarsProps = {
  rating: number;
  count?: number;
  className?: string;
};

/** Valoración de 0 a 5 con medias estrellas. Accesible como texto. */
export function RatingStars({ rating, count, className }: RatingStarsProps) {
  const t = useTranslations("common");
  const locale = intlLocale(toLocale(useLocale()));
  const value = formatRating(rating, locale);
  const label =
    count !== undefined
      ? t("ratingWithCount", { rating: value, count })
      : t("rating", { rating: value });
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-sm", className)}>
      <span className="flex" role="img" aria-label={label}>
        {starFills(rating).map((fill, i) => (
          <span key={i} className="relative size-4" aria-hidden>
            <StarIcon
              className="text-muted-foreground/40 absolute inset-0 size-4"
              strokeWidth={1.5}
            />
            <span
              className="absolute inset-0 overflow-hidden"
              style={{ width: `${fill * 100}%` }}
            >
              <StarIcon
                className="fill-warning text-warning size-4"
                strokeWidth={1.5}
              />
            </span>
          </span>
        ))}
      </span>
      <span className="font-mono tabular-nums" aria-hidden>
        {value}
      </span>
      {count !== undefined ? (
        <span className="text-muted-foreground" aria-hidden>
          ({count})
        </span>
      ) : null}
    </span>
  );
}
