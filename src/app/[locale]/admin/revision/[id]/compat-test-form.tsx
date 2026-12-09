"use client";

import { useActionState, useId } from "react";
import {
  recordCompatTest,
  type ActionResult,
} from "@/app/[locale]/admin/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

/** Registrar una prueba de la versión en una combinación (POR-02, MOD-03). */
export function CompatTestForm({
  target,
  combos,
}: {
  target: string;
  combos: { id: number; name: string }[];
}) {
  const [state, action, pending] = useActionState<
    ActionResult | null,
    FormData
  >(recordCompatTest, null);
  const id = useId();
  const f = (n: string) => `${id}-${n}`;
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="target" value={target} />
      <div className="space-y-1">
        <Label htmlFor={f("combo")}>Combinación</Label>
        <select
          id={f("combo")}
          name="combo"
          required
          className="border-input bg-background h-9 w-full rounded-md border px-2 text-sm"
        >
          {combos.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>
      <fieldset className="flex gap-4 text-sm">
        <legend className="sr-only">Resultado</legend>
        <label className="flex items-center gap-2">
          <input type="radio" name="result" value="tested" defaultChecked />
          Funciona
        </label>
        <label className="flex items-center gap-2">
          <input type="radio" name="result" value="failed" />
          Falla
        </label>
      </fieldset>
      <div className="space-y-1">
        <Label htmlFor={f("notes")}>Notas</Label>
        <Textarea
          id={f("notes")}
          name="notes"
          rows={3}
          placeholder="Pasos, diferencias o el fallo. Obligatorio si falla."
        />
      </div>
      <div className="grid grid-cols-[1fr_6rem] gap-3">
        <div className="space-y-1">
          <Label htmlFor={f("evidence")}>Evidencia (enlace)</Label>
          <Input
            id={f("evidence")}
            name="evidenceUrl"
            type="url"
            placeholder="https://"
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor={f("minutes")}>Minutos</Label>
          <Input
            id={f("minutes")}
            name="minutes"
            type="number"
            min={0}
            max={600}
          />
        </div>
      </div>
      <p className="text-muted-foreground text-xs">
        Prueba el ZIP descargado de esta página desde una cuenta independiente,
        siguiendo TESTS.md. Se registra con la huella de esta versión.
      </p>
      {state ? (
        <p
          role={state.ok ? "status" : "alert"}
          className={state.ok ? "text-sm" : "text-destructive text-sm"}
        >
          {state.ok ? state.message : state.error}
        </p>
      ) : null}
      <Button type="submit" size="sm" variant="outline" disabled={pending}>
        Registrar prueba
      </Button>
    </form>
  );
}
