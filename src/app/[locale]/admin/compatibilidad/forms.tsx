"use client";

import { useActionState, useId } from "react";
import {
  saveCompatTarget,
  updateCompatSettings,
  type ActionResult,
} from "@/app/[locale]/admin/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function Result({ state }: { state: ActionResult | null }) {
  if (!state) return null;
  return state.ok ? (
    <p role="status" className="text-sm">
      {state.message}
    </p>
  ) : (
    <p role="alert" className="text-destructive text-sm">
      {state.error}
    </p>
  );
}

export type TargetValues = {
  id: number | null;
  client: string;
  plan: string;
  importMode: string;
  active: boolean;
  sortOrder: number;
};

/** Alta (sin id) o edición de una combinación. */
export function TargetForm({ values }: { values: TargetValues }) {
  const [state, action, pending] = useActionState<
    ActionResult | null,
    FormData
  >(saveCompatTarget, null);
  const id = useId();
  const f = (n: string) => `${id}-${n}`;
  return (
    <form
      action={action}
      className="grid gap-3 sm:grid-cols-[1fr_1fr_1fr_5rem_auto_auto] sm:items-end"
    >
      <input type="hidden" name="target" value={values.id ?? ""} />
      <div className="space-y-1">
        <Label htmlFor={f("client")} className="text-xs">
          Cliente de Claude
        </Label>
        <Input
          id={f("client")}
          name="client"
          required
          minLength={2}
          maxLength={60}
          defaultValue={values.client}
          placeholder="Por ejemplo, web"
          className="h-9"
        />
      </div>
      <div className="space-y-1">
        <Label htmlFor={f("plan")} className="text-xs">
          Plan
        </Label>
        <Input
          id={f("plan")}
          name="plan"
          required
          minLength={2}
          maxLength={60}
          defaultValue={values.plan}
          className="h-9"
        />
      </div>
      <div className="space-y-1">
        <Label htmlFor={f("mode")} className="text-xs">
          Modo de importación (opcional)
        </Label>
        <Input
          id={f("mode")}
          name="importMode"
          maxLength={80}
          defaultValue={values.importMode}
          className="h-9"
        />
      </div>
      <div className="space-y-1">
        <Label htmlFor={f("order")} className="text-xs">
          Orden
        </Label>
        <Input
          id={f("order")}
          name="sortOrder"
          type="number"
          min={0}
          max={999}
          defaultValue={values.sortOrder}
          className="h-9"
        />
      </div>
      <div className="flex h-9 items-center gap-2">
        <input
          id={f("active")}
          name="active"
          type="checkbox"
          defaultChecked={values.active}
          className="size-4"
        />
        <Label htmlFor={f("active")} className="font-normal">
          Activa
        </Label>
      </div>
      <Button type="submit" size="sm" disabled={pending}>
        {values.id === null ? "Añadir" : "Guardar"}
      </Button>
      <div className="sm:col-span-6">
        <Result state={state} />
      </div>
    </form>
  );
}

export function CompatSettingsForm({
  maxAgeDays,
  requiredForSale,
}: {
  maxAgeDays: number;
  requiredForSale: boolean;
}) {
  const [state, action, pending] = useActionState<
    ActionResult | null,
    FormData
  >(updateCompatSettings, null);
  const id = useId();
  return (
    <form action={action} className="space-y-4">
      <div className="max-w-xs space-y-1">
        <Label htmlFor={`${id}-days`}>Días hasta que una prueba caduca</Label>
        <Input
          id={`${id}-days`}
          name="maxAgeDays"
          type="number"
          min={1}
          max={365}
          required
          defaultValue={maxAgeDays}
        />
      </div>
      <div className="flex items-start gap-3">
        <input
          id={`${id}-sale`}
          name="requiredForSale"
          type="checkbox"
          defaultChecked={requiredForSale}
          className="mt-1 size-4"
        />
        <Label htmlFor={`${id}-sale`} className="block font-normal">
          Exigir compatibilidad probada para vender
          <span className="text-muted-foreground block text-sm">
            Decisión D02. Si está activo, solo se vende lo que tiene al menos
            una combinación probada y vigente en su versión actual; un fallo o
            una prueba caducada detienen la venta.
          </span>
        </Label>
      </div>
      <Button type="submit" disabled={pending}>
        Guardar
      </Button>
      <Result state={state} />
    </form>
  );
}
