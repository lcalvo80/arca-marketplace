import { StarIcon } from "lucide-react";
import { formatRating, starFills } from "@/lib/format";
import { cn } from "@/lib/utils";

type RatingStarsProps = {
  rating: number;
  count?: number;
  locale?: string;
  className?: string;
};

/** Valoración de 0 a 5 con medias estrellas. Accesible como texto. */
export function RatingStars({
  rating,
  count,
  locale = "es-ES",
  className,
}: RatingStarsProps) {
  const label = `${formatRating(rating, locale)} de 5${count !== undefined ? `, ${count} valoraciones` : ""}`;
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
        {formatRating(rating, locale)}
      </span>
      {count !== undefined ? (
        <span className="text-muted-foreground" aria-hidden>
          ({count})
        </span>
      ) : null}
    </span>
  );
}
