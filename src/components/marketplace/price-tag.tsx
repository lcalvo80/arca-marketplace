import { formatPrice, type Currency } from "@/lib/format";
import { cn } from "@/lib/utils";

type PriceTagProps = {
  amountCents: number;
  currency?: Currency;
  locale?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
};

const sizes = { sm: "text-sm", md: "text-base", lg: "text-2xl" };

/** Precio en tipografía mono. Los gratuitos se muestran como «Gratis». */
export function PriceTag({
  amountCents,
  currency = "EUR",
  locale,
  size = "md",
  className,
}: PriceTagProps) {
  const free = amountCents === 0;
  return (
    <span
      className={cn(
        "font-mono font-medium tabular-nums",
        sizes[size],
        free && "text-link",
        className,
      )}
    >
      {formatPrice(amountCents, currency, locale)}
    </span>
  );
}
