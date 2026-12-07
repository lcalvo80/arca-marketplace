import { ArrowRightIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

export function SectionHeader({
  id,
  title,
  description,
  href,
  linkLabel,
}: {
  id: string;
  title: string;
  description?: string;
  href?: string;
  linkLabel?: string;
}) {
  const t = useTranslations("common");
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div className="space-y-1">
        <h2 id={id} className="text-2xl font-semibold sm:text-3xl">
          {title}
        </h2>
        {description ? (
          <p className="text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {href ? (
        <Link
          href={href}
          className="text-link inline-flex min-h-11 items-center gap-1 text-sm font-medium underline-offset-4 hover:underline"
        >
          {linkLabel ?? t("seeAll")}
          <span className="sr-only">: {title}</span>
          <ArrowRightIcon className="size-4" aria-hidden />
        </Link>
      ) : null}
    </div>
  );
}
