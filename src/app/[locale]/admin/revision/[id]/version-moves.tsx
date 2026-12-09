"use client";

import { useActionState, useId } from "react";
import { moveVersion, type ActionResult } from "@/app/[locale]/admin/actions";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { VersionStatus } from "@/lib/versions/status";

const MOVE_LABEL: Partial<Record<VersionStatus, string>> = {
  quarantined: "Poner en cuarentena",
  pending: "Liberar: vuelve a revisión",
  rejected: "Rechazar",
  withdrawn: "Retirar",
};

const MOVE_HELP: Partial<Record<VersionStatus, string>> = {
  quarantined:
    "Aparta la versión mientras se investiga una señal de seguridad. No se puede aprobar ni la puede borrar el creador.",
  pending:
    "Solo si es un falso positivo: explica la evidencia. Después se revisa como cualquier otra.",
  rejected: "Se rechaza tras la investigación. El creador verá el motivo.",
  withdrawn:
    "Retirada legal o de seguridad. Si es la actual, los compradores vuelven a recibir la versión anterior; si no queda ninguna, el artefacto deja de venderse. No se puede deshacer.",
};

/** Acciones de moderación sobre una versión, con motivo obligatorio. */
export function VersionMoves({
  target,
  version,
  moves,
}: {
  target: string;
  version: string;
  moves: VersionStatus[];
}) {
  const [state, action, pending] = useActionState<
    ActionResult | null,
    FormData
  >(moveVersion, null);
  const id = useId();
  if (moves.length === 0) return null;
  return (
    <details className="mt-2">
      <summary className="cursor-pointer font-medium">
        Moderar la versión {version}
      </summary>
      <form action={action} className="mt-3 space-y-3">
        <input type="hidden" name="target" value={target} />
        <fieldset className="space-y-2">
          <legend className="sr-only">
            Qué hacer con la versión {version}
          </legend>
          {moves.map((m, i) => (
            <div key={m} className="flex items-start gap-2">
              <input
                id={`${id}-${m}`}
                type="radio"
                name="to"
                value={m}
                defaultChecked={i === 0}
                className="mt-1 size-4"
              />
              <Label htmlFor={`${id}-${m}`} className="block font-normal">
                <span className="font-medium">{MOVE_LABEL[m]}</span>
                <span className="text-muted-foreground block text-xs">
                  {MOVE_HELP[m]}
                </span>
              </Label>
            </div>
          ))}
        </fieldset>
        <div className="space-y-1">
          <Label htmlFor={`${id}-reason`}>Motivo</Label>
          <Textarea
            id={`${id}-reason`}
            name="reason"
            rows={3}
            required
            minLength={10}
            placeholder="Queda en el historial y en la auditoría."
          />
        </div>
        {state && !state.ok ? (
          <p role="alert" className="text-destructive text-sm">
            {state.error}
          </p>
        ) : null}
        <Button type="submit" variant="outline" size="sm" disabled={pending}>
          {pending ? "Guardando…" : "Aplicar"}
        </Button>
      </form>
    </details>
  );
}
