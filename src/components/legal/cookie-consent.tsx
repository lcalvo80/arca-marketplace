"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  CONSENT_COOKIE,
  CONSENT_MAX_AGE,
  consentFromCookieHeader,
  serializeConsent,
  type Consent,
} from "@/lib/consent";

const EVENT = "arca:consent";

function save(consent: Consent) {
  const secure = location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${CONSENT_COOKIE}=${serializeConsent(consent)}; Max-Age=${CONSENT_MAX_AGE}; Path=/; SameSite=Lax${secure}`;
  window.dispatchEvent(new Event(EVENT));
}

function useConsent(): Consent | null | undefined {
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
  const consent = useConsent();
  if (consent !== null) return null;
  return (
    <section
      aria-label="Cookies"
      className="bg-background fixed inset-x-3 bottom-3 z-50 mx-auto max-w-xl space-y-3 rounded-2xl border p-4 shadow-lg"
    >
      <p className="text-sm">
        Usamos cookies necesarias para que la web funcione. Con tu permiso,
        podríamos usar también cookies de medición para mejorarla (hoy no usamos
        ninguna).{" "}
        <Link href="/legal/cookies" className="text-link underline">
          Más información
        </Link>
      </p>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => save({ analytics: false })}>
          Rechazar
        </Button>
        <Button variant="outline" onClick={() => save({ analytics: true })}>
          Aceptar
        </Button>
      </div>
    </section>
  );
}

/** Cambiar la elección desde la política de cookies. */
export function ConsentSettings() {
  const consent = useConsent();
  if (consent === undefined) return null;
  return (
    <div className="space-y-3 rounded-2xl border p-4">
      <p className="text-sm" role="status">
        {consent === null
          ? "Aún no has elegido."
          : consent.analytics
            ? "Has aceptado las cookies de medición."
            : "Has rechazado las cookies de medición."}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          aria-pressed={consent?.analytics === false}
          onClick={() => save({ analytics: false })}
        >
          Rechazar medición
        </Button>
        <Button
          variant="outline"
          aria-pressed={consent?.analytics === true}
          onClick={() => save({ analytics: true })}
        >
          Aceptar medición
        </Button>
      </div>
    </div>
  );
}
