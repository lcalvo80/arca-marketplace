"use client";

import { useTranslations } from "next-intl";
import { useActionState, useId, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { startEnrollment, verifyCode, type MfaState } from "./actions";

function CodeForm({
  factorId,
  next,
  label,
}: {
  factorId: string;
  next: string;
  label: string;
}) {
  const t = useTranslations("security");
  const id = useId();
  const [state, action, pending] = useActionState<MfaState | null, FormData>(
    verifyCode,
    null,
  );
  return (
    <form action={action} className="max-w-xs space-y-3">
      <input type="hidden" name="factorId" value={factorId} />
      <input type="hidden" name="next" value={next} />
      <div className="space-y-1">
        <Label htmlFor={`${id}-code`}>{t("code")}</Label>
        <Input
          id={`${id}-code`}
          name="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="\d{6}"
          maxLength={6}
          required
        />
      </div>
      <Button type="submit" disabled={pending}>
        {label}
      </Button>
      {state?.error ? (
        <p role="alert" className="text-destructive text-sm">
          {state.error}
        </p>
      ) : state?.message ? (
        <p role="status" className="text-sm">
          {state.message}
        </p>
      ) : null}
    </form>
  );
}

/** Alta: QR y clave para la app; después, el primer código la confirma. */
export function EnrollMfa({ next }: { next: string }) {
  const t = useTranslations("security");
  const [state, setState] = useState<MfaState | null>(null);
  const [pending, start] = useTransition();
  const enrollment = state?.enrollment;
  if (!enrollment)
    return (
      <div className="space-y-3">
        <Button
          type="button"
          disabled={pending}
          onClick={() => start(async () => setState(await startEnrollment()))}
        >
          {t("enable")}
        </Button>
        {state?.error ? (
          <p role="alert" className="text-destructive text-sm">
            {state.error}
          </p>
        ) : null}
      </div>
    );
  return (
    <div className="space-y-4">
      <ol className="list-decimal space-y-2 pl-5 text-sm">
        <li>{t("step1")}</li>
        <li>{t("step2")}</li>
      </ol>
      {/* El QR lo genera Supabase como imagen SVG en data URI. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={enrollment.qr}
        alt={t("qrAlt")}
        width={180}
        height={180}
        className="rounded-lg border bg-white p-2"
      />
      <p className="text-sm">
        {t("secretLabel")}{" "}
        <code data-testid="totp-secret" className="font-mono break-all">
          {enrollment.secret}
        </code>
      </p>
      <CodeForm
        factorId={enrollment.factorId}
        next={next}
        label={t("confirm")}
      />
    </div>
  );
}

/** Sesión sin verificar con un factor ya activo: pedir el código. */
export function VerifyMfa({
  factorId,
  next,
}: {
  factorId: string;
  next: string;
}) {
  const t = useTranslations("security");
  return <CodeForm factorId={factorId} next={next} label={t("verify")} />;
}
