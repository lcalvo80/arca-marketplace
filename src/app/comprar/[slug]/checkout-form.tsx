"use client";

import Link from "next/link";
import { useActionState } from "react";
import { startCheckout, type CheckoutState } from "@/app/_actions/purchase";
import { Button } from "@/components/ui/button";

/** Texto exigido para contenido digital (UE): se guarda la aceptación con fecha. */
export const WAIVER_TEXT =
  "Solicito acceso inmediato al contenido digital y acepto que pierdo mi derecho de desistimiento.";

export function CheckoutForm({
  artifactId,
  slug,
}: {
  artifactId: string;
  slug: string;
}) {
  const [state, action, pending] = useActionState<CheckoutState, FormData>(
    startCheckout,
    null,
  );
  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="artifactId" value={artifactId} />
      <input type="hidden" name="slug" value={slug} />
      <label className="flex items-start gap-3">
        <input
          type="checkbox"
          name="waiver"
          required
          className="accent-primary mt-1 size-4"
        />
        <span className="text-sm font-medium">{WAIVER_TEXT}</span>
      </label>
      {state?.error ? (
        <p role="alert" className="text-destructive text-sm">
          {state.error}
        </p>
      ) : null}
      <p className="text-muted-foreground text-xs">
        Al comprar aceptas los{" "}
        <Link href="/legal/terminos" className="text-link underline">
          términos de uso
        </Link>{" "}
        y la{" "}
        <Link href="/legal/reembolsos" className="text-link underline">
          política de reembolsos
        </Link>
        .
      </p>
      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending ? "Abriendo el pago…" : "Ir al pago seguro"}
      </Button>
    </form>
  );
}
