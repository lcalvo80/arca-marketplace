"use client";

import { useSearchParams } from "next/navigation";

const NOTICES: Record<string, { text: string; tone: "ok" | "info" | "error" }> =
  {
    conseguido: {
      text: "¡Listo! Ya es tuyo. Lo encontrarás en tu biblioteca.",
      tone: "ok",
    },
    cancelado: {
      text: "Has cancelado el pago. No se te ha cobrado nada.",
      tone: "info",
    },
    gratis: {
      text: "No hemos podido añadirlo a tu biblioteca. Inténtalo de nuevo.",
      tone: "error",
    },
  };

/** Aviso tras conseguir gratis o volver de Stripe sin pagar. La página sigue en caché. */
export function PurchaseNotice() {
  const params = useSearchParams();
  const key = params.get("conseguido")
    ? "conseguido"
    : params.get("pago") === "cancelado"
      ? "cancelado"
      : params.get("error") === "gratis"
        ? "gratis"
        : null;
  if (!key) return null;
  const notice = NOTICES[key];
  return (
    <p
      role={notice.tone === "error" ? "alert" : "status"}
      className={
        notice.tone === "error"
          ? "border-destructive/40 text-destructive mb-6 rounded-xl border p-4 text-sm"
          : "bg-muted mb-6 rounded-xl border p-4 text-sm"
      }
    >
      {notice.text}
    </p>
  );
}
