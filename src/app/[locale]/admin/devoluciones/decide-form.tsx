"use client";

import { useActionState, useId, useState } from "react";
import { decideRefund, type ActionResult } from "@/app/[locale]/admin/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  REFUND_REMEDIES,
  remedyMovesMoney,
  type RefundRemedy,
} from "@/lib/purchase/refunds";

const LABEL: Record<RefundRemedy, string> = {
  correction: "Corrección (lo arreglamos; sin dinero)",
  price_reduction: "Reducción del precio (devolución parcial)",
  termination: "Resolución (devolución de lo que queda)",
  withdrawal: "Desistimiento (devolución de lo que queda)",
  rejected: "Rechazo motivado",
};

const select =
  "border-input bg-background h-9 w-full rounded-md border px-3 text-sm shadow-xs";

/** Decidir una solicitud (SUP-05). Las vías con dinero las envía finanzas. */
export function DecideRefundForm({
  target,
  ticket,
  refundable,
  canMoveMoney,
  suggested,
}: {
  target: string;
  ticket: string | null;
  /** Lo que queda por devolver, ya formateado. */
  refundable: string;
  canMoveMoney: boolean;
  suggested: RefundRemedy;
}) {
  const id = useId();
  const options = REFUND_REMEDIES.filter(
    (r) => canMoveMoney || !remedyMovesMoney(r),
  );
  const [remedy, setRemedy] = useState<RefundRemedy>(
    options.includes(suggested) ? suggested : "correction",
  );
  const [state, action, pending] = useActionState<
    ActionResult | null,
    FormData
  >(decideRefund, null);
  if (state?.ok)
    return (
      <p role="status" className="text-sm">
        {state.message}
      </p>
    );
  return (
    <form action={action} className="grid gap-3 sm:grid-cols-2">
      <input type="hidden" name="target" value={target} />
      <input type="hidden" name="ticket" value={ticket ?? ""} />
      <div className="space-y-1">
        <Label htmlFor={`${id}-remedy`}>Decisión</Label>
        <select
          id={`${id}-remedy`}
          name="remedy"
          value={remedy}
          onChange={(e) => setRemedy(e.target.value as RefundRemedy)}
          className={select}
        >
          {options.map((r) => (
            <option key={r} value={r}>
              {LABEL[r]}
            </option>
          ))}
        </select>
      </div>
      {remedy === "price_reduction" ? (
        <div className="space-y-1">
          <Label htmlFor={`${id}-amount`}>
            Importe en euros (máximo {refundable})
          </Label>
          <Input
            id={`${id}-amount`}
            name="amount"
            required
            inputMode="decimal"
            pattern="[0-9]+([.,][0-9]{1,2})?"
          />
        </div>
      ) : remedyMovesMoney(remedy) ? (
        <p className="text-muted-foreground self-end text-sm">
          Se devuelve {refundable}.
        </p>
      ) : null}
      <div className="space-y-1 sm:col-span-2">
        <Label htmlFor={`${id}-note`}>
          {remedyMovesMoney(remedy)
            ? "Nota para quien lo pidió (opcional)"
            : "Motivo (lo recibe quien lo pidió)"}
        </Label>
        <Input
          id={`${id}-note`}
          name="note"
          required={!remedyMovesMoney(remedy)}
          minLength={remedyMovesMoney(remedy) ? undefined : 10}
          maxLength={1000}
        />
      </div>
      <div className="flex items-center gap-3 sm:col-span-2">
        <Button type="submit" disabled={pending}>
          {remedyMovesMoney(remedy) ? "Aprobar y devolver" : "Guardar decisión"}
        </Button>
        {state && !state.ok ? (
          <p role="alert" className="text-destructive text-sm">
            {state.error}
          </p>
        ) : null}
      </div>
    </form>
  );
}
