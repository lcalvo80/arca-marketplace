import type { ActionResult } from "@/app/[locale]/admin/actions";

/** Resultado de una acción de administración, debajo de su formulario. */
export function ActionMessage({ state }: { state: ActionResult | null }) {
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
