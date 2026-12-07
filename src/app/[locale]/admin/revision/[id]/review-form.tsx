"use client";

import { useActionState, useId, useState } from "react";
import {
  reviewArtifact,
  reviewVersion,
  type ActionResult,
} from "@/app/[locale]/admin/actions";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function ReviewForm({
  kind,
  target,
  manualChecks,
  approvable,
}: {
  kind: "artifact" | "version";
  target: string;
  manualChecks: readonly string[];
  /** false si alguna comprobación automática falla. */
  approvable: boolean;
}) {
  const [state, action, pending] = useActionState<
    ActionResult | null,
    FormData
  >(kind === "artifact" ? reviewArtifact : reviewVersion, null);
  const [checked, setChecked] = useState<boolean[]>(
    manualChecks.map(() => false),
  );
  const id = useId();
  const allChecked = checked.every(Boolean);

  return (
    <form action={action} className="space-y-6">
      <input type="hidden" name="target" value={target} />
      <fieldset className="space-y-3">
        <legend className="font-medium">Comprobaciones a mano</legend>
        {manualChecks.map((label, i) => (
          <div key={label} className="flex items-start gap-3">
            <input
              id={`${id}-${i}`}
              type="checkbox"
              className="mt-1 size-4"
              checked={checked[i]}
              onChange={(e) =>
                setChecked((c) =>
                  c.map((v, j) => (j === i ? e.target.checked : v)),
                )
              }
            />
            <Label htmlFor={`${id}-${i}`} className="leading-snug font-normal">
              {label}
            </Label>
          </div>
        ))}
      </fieldset>
      <div className="space-y-2">
        <Label htmlFor={`${id}-reason`}>Motivo del rechazo</Label>
        <Textarea
          id={`${id}-reason`}
          name="reason"
          rows={4}
          aria-describedby={`${id}-reason-help`}
          placeholder="Qué tiene que cambiar el creador. Lo verá en su panel."
        />
        <p id={`${id}-reason-help`} className="text-muted-foreground text-sm">
          Obligatorio para rechazar (10 caracteres como mínimo). No hace falta
          para aprobar.
        </p>
      </div>
      {state && !state.ok ? (
        <p role="alert" className="text-destructive text-sm">
          {state.error}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-3">
        <Button
          type="submit"
          name="decision"
          value="approve"
          variant="signal"
          disabled={pending || !approvable || !allChecked}
        >
          {kind === "artifact" ? "Aprobar y publicar" : "Aprobar versión"}
        </Button>
        <Button
          type="submit"
          name="decision"
          value="reject"
          variant="outline"
          disabled={pending}
        >
          Rechazar
        </Button>
      </div>
      {!approvable ? (
        <p className="text-muted-foreground text-sm">
          No se puede aprobar mientras falle alguna comprobación automática.
        </p>
      ) : !allChecked ? (
        <p className="text-muted-foreground text-sm">
          Marca las comprobaciones a mano para poder aprobar.
        </p>
      ) : null}
    </form>
  );
}
