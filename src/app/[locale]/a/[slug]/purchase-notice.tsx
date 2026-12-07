"use client";

import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";

const NOTICES = {
  conseguido: { text: "claimed", tone: "ok" },
  cancelado: { text: "cancelled", tone: "info" },
  gratis: { text: "freeError", tone: "error" },
} as const;

/** Aviso tras conseguir gratis o volver de Stripe sin pagar. La página sigue en caché. */
export function PurchaseNotice() {
  const params = useSearchParams();
  const t = useTranslations("notice");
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
      {t(notice.text)}
    </p>
  );
}
