"use client";

import { useActionState } from "react";
import { retryRefund } from "@/app/[locale]/admin/actions";
import { ActionMessage } from "@/components/admin/action-message";
import { Button } from "@/components/ui/button";

/** Termina una devolución a medias. Repetirla no paga dos veces (B-03). */
export function RetryRefundForm({ target }: { target: string }) {
  const [state, action, pending] = useActionState(retryRefund, null);
  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="target" value={target} />
      <Button type="submit" size="sm" variant="outline" disabled={pending}>
        {pending ? "Reintentando…" : "Reintentar"}
      </Button>
      <ActionMessage state={state} />
    </form>
  );
}
