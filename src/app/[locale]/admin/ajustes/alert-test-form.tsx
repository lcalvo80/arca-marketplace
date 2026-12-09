"use client";

import { useActionState } from "react";
import { sendTestAlert, type ActionResult } from "@/app/[locale]/admin/actions";
import { Button } from "@/components/ui/button";

/** Envía un error de prueba a Sentry para comprobar las alertas (R4). */
export function AlertTestForm() {
  const [state, action, pending] = useActionState<ActionResult | null>(
    () => sendTestAlert(),
    null,
  );
  return (
    <form action={action} className="space-y-3">
      <Button type="submit" variant="outline" disabled={pending}>
        {pending ? "Enviando…" : "Enviar un error de prueba"}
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
