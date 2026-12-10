"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  CONSENT_COOKIE,
  CONSENT_MAX_AGE,
  consentFromCookieHeader,
  serializeConsent,
  type Consent,
} from "@/lib/consent";

const EVENT = "glivik:consent";

function save(consent: Consent) {
  const secure = location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${CONSENT_COOKIE}=${serializeConsent(consent)}; Max-Age=${CONSENT_MAX_AGE}; Path=/; SameSite=Lax${secure}`;
  window.dispatchEvent(new Event(EVENT));
}

export function useConsent(): Consent | null | undefined {
  // undefined = aún no se ha leído (servidor y primer render).
  const [consent, setConsent] = useState<Consent | null | undefined>();
  useEffect(() => {
    const read = () => setConsent(consentFromCookieHeader(document.cookie));
    read();
    window.addEventListener(EVENT, read);
    return () => window.removeEventListener(EVENT, read);
  }, []);
  return consent;
}

/** Aviso de cookies: aparece hasta que eliges. Aceptar y rechazar pesan igual. */
export function CookieBanner() {
  const t = useTranslations("cookies");
  const consent = useConsent();
  if (consent !== null) return null;
  return (
    <section
      aria-label={t("label")}
      className="bg-background fixed inset-x-3 bottom-20 z-50 mx-auto max-w-xl space-y-3 rounded-2xl border p-4 shadow-lg md:bottom-3"
    >
      <p className="text-sm">
        {t("text")}{" "}
        <Link href="/legal/cookies" className="text-link underline">
          {t("more")}
        </Link>
      </p>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => save({ analytics: false })}>
          {t("reject")}
        </Button>
        <Button variant="outline" onClick={() => save({ analytics: true })}>
          {t("accept")}
        </Button>
      </div>
    </section>
  );
}

/** Cambiar la elección desde la política de cookies. */
export function ConsentSettings() {
  const t = useTranslations("cookies");
  const consent = useConsent();
  if (consent === undefined) return null;
  return (
    <div className="space-y-3 rounded-2xl border p-4">
      <p className="text-sm" role="status">
        {consent === null
          ? t("none")
          : consent.analytics
            ? t("accepted")
            : t("rejected")}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          aria-pressed={consent?.analytics === false}
          onClick={() => save({ analytics: false })}
        >
          {t("rejectMeasurement")}
        </Button>
        <Button
          variant="outline"
          aria-pressed={consent?.analytics === true}
          onClick={() => save({ analytics: true })}
        >
          {t("acceptMeasurement")}
        </Button>
      </div>
    </div>
  );
}
