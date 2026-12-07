"use client";

import { useActionState } from "react";
import {
  updateSettings,
  type ActionResult,
} from "@/app/[locale]/admin/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const pct = (bps: number) => String(bps / 100).replace(".", ",");

export function SettingsForm({
  defaultFee,
  foundingFee,
}: {
  defaultFee: number;
  foundingFee: number;
}) {
  const [state, action, pending] = useActionState<
    ActionResult | null,
    FormData
  >(updateSettings, null);
  return (
    <form action={action} className="max-w-md space-y-6">
      <div className="space-y-2">
        <Label htmlFor="defaultFee">Comisión general (%)</Label>
        <Input
          id="defaultFee"
          name="defaultFee"
          inputMode="decimal"
          required
          defaultValue={pct(defaultFee)}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="foundingFee">
          Comisión de Creadores Fundadores (%)
        </Label>
        <Input
          id="foundingFee"
          name="foundingFee"
          inputMode="decimal"
          required
          defaultValue={pct(foundingFee)}
        />
      </div>
      <Button type="submit" disabled={pending}>
        Guardar comisiones
      </Button>
      <p
        aria-live="polite"
        className={
          state && !state.ok
            ? "text-destructive text-sm"
            : "text-muted-foreground text-sm"
        }
      >
        {state ? (state.ok ? state.message : state.error) : null}
      </p>
    </form>
  );
}
