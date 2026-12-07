import { useLocale, useTranslations } from "next-intl";
import { formatPrice, type Currency } from "@/lib/format";
import { intlLocale, toLocale } from "@/lib/i18n/locale";
import { cn } from "@/lib/utils";

type PriceTagProps = {
  amountCents: number;
  currency?: Currency;
  size?: "sm" | "md" | "lg";
  className?: string;
};

const sizes = { sm: "text-sm", md: "text-base", lg: "text-2xl" };

/** Precio en tipografía mono, con el formato del idioma. Los gratuitos se muestran como «Gratis». */
export function PriceTag({
  amountCents,
  currency = "EUR",
  size = "md",
  className,
}: PriceTagProps) {
  const t = useTranslations("common");
  const locale = intlLocale(toLocale(useLocale()));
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
      {formatPrice(amountCents, currency, locale, t("free"))}
    </span>
  );
}
