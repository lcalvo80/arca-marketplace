"use client";

import { useActionState, useId } from "react";
import { saveCategory, type ActionResult } from "@/app/[locale]/admin/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export type CategoryFormValues = {
  id: number | null;
  slug: string;
  nameEs: string;
  nameEn: string;
  icon: string | null;
  sortOrder: number;
};

/** Alta (sin id) o edición de una categoría. */
export function CategoryForm({
  values,
  icons,
}: {
  values: CategoryFormValues;
  icons: string[];
}) {
  const [state, action, pending] = useActionState<
    ActionResult | null,
    FormData
  >(saveCategory, null);
  const id = useId();
  const field = (name: string) => `${id}-${name}`;
  return (
    <form
      action={action}
      className="grid gap-3 sm:grid-cols-[1fr_1fr_1fr_9rem_5rem_auto] sm:items-end"
    >
      <input type="hidden" name="target" value={values.id ?? ""} />
      <div className="space-y-1">
        <Label htmlFor={field("es")} className="text-xs">
          Nombre (español)
        </Label>
        <Input
          id={field("es")}
          name="nameEs"
          required
          minLength={2}
          maxLength={40}
          defaultValue={values.nameEs}
          className="h-9"
        />
      </div>
      <div className="space-y-1">
        <Label htmlFor={field("en")} className="text-xs">
          Nombre (inglés)
        </Label>
        <Input
          id={field("en")}
          name="nameEn"
          required
          minLength={2}
          maxLength={40}
          defaultValue={values.nameEn}
          className="h-9"
        />
      </div>
      <div className="space-y-1">
        <Label htmlFor={field("slug")} className="text-xs">
          Identificador en la URL
        </Label>
        <Input
          id={field("slug")}
          name="slug"
          required
          pattern="[a-z0-9-]{2,40}"
          title="Minúsculas, números y guiones, sin acentos"
          defaultValue={values.slug}
          className="h-9 font-mono"
        />
      </div>
      <div className="space-y-1">
        <Label htmlFor={field("icon")} className="text-xs">
          Icono
        </Label>
        <select
          id={field("icon")}
          name="icon"
          defaultValue={values.icon ?? ""}
          className="border-input bg-background h-9 w-full rounded-md border px-2 text-sm"
        >
          <option value="">Chispa (por defecto)</option>
          {icons.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
      </div>
      <div className="space-y-1">
        <Label htmlFor={field("order")} className="text-xs">
          Orden
        </Label>
        <Input
          id={field("order")}
          name="sortOrder"
          type="number"
          min={0}
          max={999}
          defaultValue={values.sortOrder}
          className="h-9"
        />
      </div>
      <Button type="submit" size="sm" variant="outline" disabled={pending}>
        {values.id === null ? "Crear" : "Guardar"}
      </Button>
      <p
        aria-live="polite"
        className={
          state && !state.ok
            ? "text-destructive text-sm sm:col-span-full"
            : "text-muted-foreground text-sm sm:col-span-full"
        }
      >
        {state ? (state.ok ? state.message : state.error) : null}
      </p>
    </form>
  );
}
