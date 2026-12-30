"use client";

import { useTranslations } from "next-intl";
import { useEffect, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { useRouter } from "@/i18n/navigation";
import { nextCheckDelay } from "@/lib/purchase/order-watch";

/**
 * Vuelve de pagar y Stripe aún no lo ha confirmado: la página se comprueba
 * sola, cada vez más despacio y durante unos dos minutos. Después lo explica y
 * deja comprobarlo a mano. Al confirmarse, el servidor deja de mostrarlo.
 */
export function OrderWatcher() {
  const t = useTranslations("orderWatch");
  const router = useRouter();
  const [checks, setChecks] = useState(0);
  const [checking, startTransition] = useTransition();
  const delay = nextCheckDelay(checks);

  useEffect(() => {
    if (delay === null || checking) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    function check() {
      setChecks((n) => n + 1);
      startTransition(() => router.refresh());
    }
    function schedule() {
      clearTimeout(timer);
      // Con la pestaña oculta no se pregunta; al volver a ella, enseguida.
      if (document.visibilityState === "visible")
        timer = setTimeout(check, delay ?? 0);
    }
    schedule();
    document.addEventListener("visibilitychange", schedule);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", schedule);
    };
  }, [delay, checking, router]);

  if (delay !== null)
    return <p className="text-muted-foreground text-sm">{t("auto")}</p>;
  return (
    <div className="space-y-3">
      <p role="status" className="text-sm">
        {t("slow")}
      </p>
      <Button
        variant="outline"
        disabled={checking}
        onClick={() => startTransition(() => router.refresh())}
      >
        {checking ? t("checking") : t("check")}
      </Button>
    </div>
  );
}
