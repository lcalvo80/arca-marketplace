"use client";

import { useActionState, useId } from "react";
import {
  updateLibrarySettings,
  type ActionResult,
} from "@/app/[locale]/admin/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/**
 * Qué actualizaciones entran en la licencia (LIB-04). Es la decisión D04:
 * vacío = todas, como hasta ahora.
 */
export function UpdatesForm({ windowDays }: { windowDays: number | null }) {
  const [state, action, pending] = useActionState<
    ActionResult | null,
    FormData
  >(updateLibrarySettings, null);
  const id = useId();
  return (
    <form action={action} className="space-y-4">
      <div className="max-w-xs space-y-1">
        <Label htmlFor={`${id}-days`}>
          Días de actualizaciones incluidas tras la compra
        </Label>
        <Input
          id={`${id}-days`}
          name="windowDays"
          type="number"
          min={0}
          max={3650}
          placeholder="Todas"
          defaultValue={windowDays ?? ""}
        />
        <p className="text-muted-foreground text-sm">
          Decisión D04. Déjalo vacío para incluir todas las versiones futuras.
          Con un número, el comprador solo descarga las versiones publicadas
          hasta esos días después de su compra; siempre conserva las anteriores.
        </p>
      </div>
      <Button type="submit" disabled={pending}>
        Guardar
      </Button>
      {state ? (
        state.ok ? (
          <p role="status" className="text-sm">
            {state.message}
          </p>
        ) : (
          <p role="alert" className="text-destructive text-sm">
            {state.error}
          </p>
        )
      ) : null}
    </form>
  );
}
