"use client";

import { SlidersHorizontalIcon } from "lucide-react";
import Form from "next/form";
import { useId, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  LICENSE_LABELS,
  LICENSES,
  MIN_RATINGS,
  SORT_LABELS,
  SORTS,
  type CatalogFilters,
} from "@/lib/catalog/filters";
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
  const formRef = useRef<HTMLFormElement>(null);
  const submit = () => formRef.current?.requestSubmit();

  return (
    <Form
      ref={formRef}
      scroll={false}
      action="/explore"
      role="search"
      aria-label="Filtrar el catálogo"
      className="space-y-5"
      onChange={(e) => {
        // El texto se envía con Enter o con el botón; el resto, al cambiar.
        if ((e.target as HTMLElement).getAttribute("name") !== "q") submit();
      }}
    >
      <div className="space-y-1.5">
        <label htmlFor={`${uid}-q`} className="text-sm font-medium">
          Buscar
        </label>
        <Input
          id={`${uid}-q`}
          name="q"
          type="search"
          defaultValue={filters.q}
          placeholder="Kanban, presupuesto…"
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor={`${uid}-category`} className="text-sm font-medium">
          Categoría
        </label>
        <select
          id={`${uid}-category`}
          name="category"
          defaultValue={filters.category ?? ""}
          className={selectClass}
        >
          <option value="">Todas</option>
          {categories.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <fieldset className="space-y-1.5">
        <legend className="text-sm font-medium">Precio</legend>
        {(
          [
            ["all", "Todos"],
            ["free", "Gratis"],
            ["paid", "De pago"],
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
            {label}
          </label>
        ))}
      </fieldset>

      <div className="space-y-1.5">
        <label htmlFor={`${uid}-rating`} className="text-sm font-medium">
          Valoración
        </label>
        <select
          id={`${uid}-rating`}
          name="rating"
          defaultValue={filters.minRating?.toString() ?? ""}
          className={selectClass}
        >
          <option value="">Cualquiera</option>
          {MIN_RATINGS.map((r) => (
            <option key={r} value={r}>
              {r} estrellas o más
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-1.5">
        <label htmlFor={`${uid}-license`} className="text-sm font-medium">
          Licencia
        </label>
        <select
          id={`${uid}-license`}
          name="license"
          defaultValue={filters.license ?? ""}
          className={selectClass}
        >
          <option value="">Cualquiera</option>
          {LICENSES.map((l) => (
            <option key={l} value={l}>
              {LICENSE_LABELS[l]}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-1.5">
        <label htmlFor={`${uid}-sort`} className="text-sm font-medium">
          Ordenar por
        </label>
        <select
          id={`${uid}-sort`}
          name="sort"
          defaultValue={filters.sort}
          className={selectClass}
        >
          {SORTS.map((s) => (
            <option key={s} value={s}>
              {SORT_LABELS[s]}
            </option>
          ))}
        </select>
      </div>

      <Button type="submit" className="w-full">
        <SlidersHorizontalIcon strokeWidth={1.5} aria-hidden />
        Aplicar
      </Button>
    </Form>
  );
}
