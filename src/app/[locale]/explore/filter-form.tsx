"use client";

import { LoaderCircleIcon, SlidersHorizontalIcon } from "lucide-react";
import Form from "next/form";
import { useLocale, useTranslations } from "next-intl";
import { useId, useRef, useTransition } from "react";
import { useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  LICENSES,
  MIN_RATINGS,
  SORTS,
  type CatalogFilters,
} from "@/lib/catalog/filter-options";
import { toLocale, withLocale } from "@/lib/i18n/locale";
import type { Category } from "@/lib/catalog/queries";

const selectClass =
  "border-input bg-background focus-visible:border-ring focus-visible:ring-ring/50 h-11 w-full rounded-xl border px-3 text-sm outline-none focus-visible:ring-3";

/**
 * Formulario GET: funciona sin JavaScript (botón «Aplicar») y, con JavaScript,
 * se envía solo al cambiar un filtro. La URL resultante se puede compartir.
 */
export function FilterForm({
  filters,
  categories,
}: {
  filters: CatalogFilters;
  categories: Category[];
}) {
  // Prefijo único: el formulario puede estar dos veces (escritorio y panel móvil).
  const uid = useId();
  const t = useTranslations("explore");
  const licenses = useTranslations("licenses");
  const sorts = useTranslations("sorts");
  const locale = toLocale(useLocale());
  const formRef = useRef<HTMLFormElement>(null);
  const submit = () => formRef.current?.requestSubmit();
  const router = useRouter();
  const [searching, startTransition] = useTransition();

  return (
    <Form
      ref={formRef}
      scroll={false}
      action={withLocale(locale, "/explore")}
      role="search"
      aria-label={t("filterLabel")}
      className="space-y-5"
      data-searching={searching || undefined}
      onSubmit={(e) => {
        // Misma navegación que haría el formulario, pero sabiendo cuándo acaba
        // para poder avisar de que se está buscando.
        e.preventDefault();
        const search = new URLSearchParams();
        for (const [key, value] of new FormData(e.currentTarget))
          if (typeof value === "string") search.append(key, value);
        startTransition(() =>
          router.push(`/explore?${search}`, { scroll: false }),
        );
      }}
      onChange={(e) => {
        // El texto se envía con Enter o con el botón; el resto, al cambiar.
        if ((e.target as HTMLElement).getAttribute("name") !== "q") submit();
      }}
    >
      <div className="space-y-1.5">
        <label htmlFor={`${uid}-q`} className="text-sm font-medium">
          {t("search")}
        </label>
        <Input
          id={`${uid}-q`}
          name="q"
          type="search"
          defaultValue={filters.q}
          placeholder={t("searchPlaceholder")}
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor={`${uid}-category`} className="text-sm font-medium">
          {t("category")}
        </label>
        <select
          id={`${uid}-category`}
          name="category"
          defaultValue={filters.category ?? ""}
          className={selectClass}
        >
          <option value="">{t("all")}</option>
          {categories.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <fieldset className="space-y-1.5">
        <legend className="text-sm font-medium">{t("price")}</legend>
        {(
          [
            ["all", "priceAll"],
            ["free", "priceFree"],
            ["paid", "pricePaid"],
          ] as const
        ).map(([value, label]) => (
          <label
            key={value}
            className="flex min-h-11 items-center gap-2 text-sm"
          >
            <input
              type="radio"
              name="price"
              value={value}
              defaultChecked={filters.price === value}
              className="accent-primary size-4"
            />
            {t(label)}
          </label>
        ))}
      </fieldset>

      <div className="space-y-1.5">
        <label htmlFor={`${uid}-rating`} className="text-sm font-medium">
          {t("rating")}
        </label>
        <select
          id={`${uid}-rating`}
          name="rating"
          defaultValue={filters.minRating?.toString() ?? ""}
          className={selectClass}
        >
          <option value="">{t("any")}</option>
          {MIN_RATINGS.map((r) => (
            <option key={r} value={r}>
              {t("minRating", { rating: r })}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-1.5">
        <label htmlFor={`${uid}-license`} className="text-sm font-medium">
          {t("license")}
        </label>
        <select
          id={`${uid}-license`}
          name="license"
          defaultValue={filters.license ?? ""}
          className={selectClass}
        >
          <option value="">{t("any")}</option>
          {LICENSES.map((l) => (
            <option key={l} value={l}>
              {licenses(l)}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-1.5">
        <label htmlFor={`${uid}-sort`} className="text-sm font-medium">
          {t("sort")}
        </label>
        <select
          id={`${uid}-sort`}
          name="sort"
          defaultValue={filters.sort}
          className={selectClass}
        >
          {SORTS.map((s) => (
            <option key={s} value={s}>
              {sorts(s)}
            </option>
          ))}
        </select>
      </div>

      <Button
        type="submit"
        className="w-full"
        aria-busy={searching || undefined}
      >
        {searching ? (
          <LoaderCircleIcon aria-hidden className="animate-spin" />
        ) : (
          <SlidersHorizontalIcon strokeWidth={1.5} aria-hidden />
        )}
        {searching ? t("searching") : t("apply")}
      </Button>
    </Form>
  );
}
