import { render } from "@react-email/render";
import type { ReactElement } from "react";
import {
  AppealUpdate,
  NewVersion,
  Purchase,
  ReportUpdate,
  ReviewResult,
  Sale,
  SecurityAlert,
  SignInLink,
  SuspendedForBuyer,
  TicketUpdate,
  WeeklySummary,
  Welcome,
} from "@/emails/templates";
import { emailCopy } from "@/emails/copy";
import { formatPrice, type Currency } from "@/lib/format";
import { intlLocale, type Locale } from "@/lib/i18n/locale";
import { reasonLabel } from "@/lib/moderation/reports";
import en from "../../../messages/en.json";

/*
 * Correos listos para enviar: asunto, HTML y texto plano. Las URL se montan
 * aquí a partir de la dirección pública del sitio.
 */

export type Email = { subject: string; html: string; text: string };

async function build(subject: string, element: ReactElement): Promise<Email> {
  const [html, text] = await Promise.all([
    render(element),
    render(element, {
      plainText: true,
      htmlToTextOptions: {
        selectors: [{ selector: "h1", options: { uppercase: false } }],
      },
    }),
  ]);
  return { subject, html, text };
}

/**
 * Raíz de los enlaces. En inglés llevan `/en`; en español van sin prefijo
 * (el proxy usa el idioma por defecto).
 */
function base(siteUrl: string, locale: Locale = "es"): string {
  const root = siteUrl.replace(/\/$/, "");
  return locale === "en" ? `${root}/en` : root;
}

function price(cents: number, currency: Currency, locale: Locale): string {
  return formatPrice(
    cents,
    currency,
    intlLocale(locale),
    locale === "en" ? "Free" : "Gratis",
  );
}

function reason(value: string, locale: Locale): string {
  if (locale === "es") return reasonLabel(value);
  return (en.report.reasons as Record<string, string>)[value] ?? value;
}

export function welcomeEmail(data: {
  name: string;
  siteUrl: string;
  locale: Locale;
}) {
  const site = base(data.siteUrl, data.locale);
  return build(
    emailCopy(data.locale).welcome.subject,
    <Welcome
      locale={data.locale}
      name={data.name}
      exploreUrl={`${site}/explore`}
      creatorUrl={`${site}/onboarding/creador`}
    />,
  );
}

/**
 * Plantillas de acceso para Supabase Auth (enlace mágico y confirmación).
 * El enlace va directo a nuestra vuelta (`{{ .RedirectTo }}`, que es
 * `/auth/confirm?next=…`) con el `token_hash`: así funciona aunque el correo lo abra en otro
 * navegador, a diferencia de `{{ .ConfirmationURL }}` con PKCE.
 */
export const SIGN_IN_URL =
  "{{ .RedirectTo }}&token_hash={{ .TokenHash }}&type=email";

export function signInTemplate(firstTime: boolean) {
  return build(
    firstTime
      ? "Confirma tu correo en Glivik"
      : "Tu enlace para entrar en Glivik",
    <SignInLink url={SIGN_IN_URL} firstTime={firstTime} />,
  );
}

export function purchaseEmail(data: {
  title: string;
  amountCents: number;
  currency: Currency;
  orderId: string;
  siteUrl: string;
  locale: Locale;
  /** Lo que aceptó al pagar (fechas ISO y versiones `slug@AAAA-MM-DD`). */
  consent?: {
    waiverAcceptedAt: string | null;
    termsVersion: string | null;
    refundsVersion: string | null;
  };
}) {
  const site = base(data.siteUrl, data.locale);
  const consent = data.consent
    ? {
        waiverAt: data.consent.waiverAcceptedAt
          ? consentDate(data.consent.waiverAcceptedAt, data.locale)
          : null,
        terms: versionDate(data.consent.termsVersion),
        refunds: versionDate(data.consent.refundsVersion),
      }
    : null;
  return build(
    emailCopy(data.locale).purchase.subject(data.title),
    <Purchase
      locale={data.locale}
      title={data.title}
      price={price(data.amountCents, data.currency, data.locale)}
      libraryUrl={`${site}/library`}
      orderUrl={`${site}/pedidos/${data.orderId}`}
      consent={consent}
    />,
  );
}

/** Fecha y hora de Madrid del consentimiento, en el idioma del correo. */
function consentDate(iso: string, locale: Locale): string {
  return new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "es-ES", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "Europe/Madrid",
  }).format(new Date(iso));
}

/** `terminos@2026-12-07` → `2026-12-07`. */
function versionDate(version: string | null): string | null {
  if (!version) return null;
  return version.split("@")[1] ?? version;
}

export function saleEmail(data: {
  title: string;
  netCents: number;
  currency: Currency;
  siteUrl: string;
  locale: Locale;
}) {
  return build(
    emailCopy(data.locale).sale.subject(data.title),
    <Sale
      locale={data.locale}
      title={data.title}
      net={price(Math.max(0, data.netCents), data.currency, data.locale)}
      salesUrl={`${base(data.siteUrl, data.locale)}/dashboard/ventas`}
    />,
  );
}

export function reviewResultEmail(data: {
  title: string;
  slug: string;
  artifactId: string;
  version?: string;
  approved: boolean;
  reason?: string | null;
  siteUrl: string;
  locale: Locale;
}) {
  const site = base(data.siteUrl, data.locale);
  const c = emailCopy(data.locale).review;
  return build(
    c.subject(c.what(data.title, data.version), data.approved),
    <ReviewResult
      locale={data.locale}
      title={data.title}
      version={data.version}
      approved={data.approved}
      reason={data.reason}
      url={
        data.approved
          ? `${site}/a/${data.slug}`
          : `${site}/dashboard/artefactos/${data.artifactId}`
      }
      kitUrl={
        data.approved && !data.version
          ? `${site}/dashboard/artefactos/${data.artifactId}/kit`
          : undefined
      }
    />,
  );
}

export function newVersionEmail(data: {
  title: string;
  slug: string;
  version: string;
  changelog: string | null;
  siteUrl: string;
  locale: Locale;
}) {
  const site = base(data.siteUrl, data.locale);
  return build(
    emailCopy(data.locale).newVersion.subject(data.title, data.version),
    <NewVersion
      locale={data.locale}
      title={data.title}
      version={data.version}
      changelog={data.changelog}
      libraryUrl={`${site}/library`}
      artifactUrl={`${site}/a/${data.slug}`}
    />,
  );
}

export function weeklySummaryEmail(data: {
  name: string;
  sales: number;
  net: { currency: Currency; cents: number }[];
  reviews: number;
  siteUrl: string;
  locale: Locale;
}) {
  const site = base(data.siteUrl, data.locale);
  return build(
    emailCopy(data.locale).weekly.subject,
    <WeeklySummary
      locale={data.locale}
      name={data.name}
      sales={data.sales}
      net={data.net.map((n) => price(n.cents, n.currency, data.locale))}
      reviews={data.reviews}
      dashboardUrl={`${site}/dashboard`}
      settingsUrl={`${site}/dashboard#avisos`}
    />,
  );
}

export function ticketEmail(data: {
  number: number;
  kind: "opened" | "reply" | "shared";
  ticketId: string | null;
  siteUrl: string;
  locale: Locale;
}) {
  const site = base(data.siteUrl, data.locale);
  return build(
    emailCopy(data.locale).ticket.subject(data.number, data.kind),
    <TicketUpdate
      locale={data.locale}
      number={data.number}
      kind={data.kind}
      ticketUrl={
        data.ticketId ? `${site}/account/tickets/${data.ticketId}` : null
      }
    />,
  );
}

export function reportEmail(data: {
  reportId: string;
  number: number;
  kind: "received" | "decided" | "creator";
  artifactTitle: string;
  reason: string;
  decision: string | null;
  outcome: "resolved" | "dismissed" | null;
  suspended: boolean;
  siteUrl: string;
  locale: Locale;
}) {
  const site = base(data.siteUrl, data.locale);
  return build(
    emailCopy(data.locale).report.subject(
      data.number,
      data.kind,
      data.artifactTitle,
    ),
    <ReportUpdate
      locale={data.locale}
      number={data.number}
      kind={data.kind}
      artifactTitle={data.artifactTitle}
      reason={reason(data.reason, data.locale)}
      decision={data.decision}
      outcome={data.outcome}
      suspended={data.suspended}
      helpUrl={`${site}/help`}
      policyUrl={`${site}/legal/contenido-prohibido`}
      appealUrl={`${site}/recurso/${data.reportId}`}
    />,
  );
}

export function appealEmail(data: {
  reportId: string;
  number: number;
  kind: "received" | "decided";
  artifactTitle: string;
  overturned: boolean;
  decision: string | null;
  siteUrl: string;
  locale: Locale;
}) {
  const site = base(data.siteUrl, data.locale);
  return build(
    emailCopy(data.locale).appeal.subject(data.number, data.kind),
    <AppealUpdate
      locale={data.locale}
      number={data.number}
      kind={data.kind}
      artifactTitle={data.artifactTitle}
      overturned={data.overturned}
      decision={data.decision}
      appealUrl={`${site}/recurso/${data.reportId}`}
    />,
  );
}

/** Motivos que piden dejar de usar el producto (MOD-05). */
const SAFETY_REASONS = new Set(["malware", "personal_data", "illegal"]);

export function suspendedBuyerEmail(data: {
  artifactTitle: string;
  reason: string;
  siteUrl: string;
  locale: Locale;
}) {
  return build(
    emailCopy(data.locale).suspended.subject(data.artifactTitle),
    <SuspendedForBuyer
      locale={data.locale}
      artifactTitle={data.artifactTitle}
      urgent={SAFETY_REASONS.has(data.reason)}
      ordersUrl={`${base(data.siteUrl, data.locale)}/pedidos`}
    />,
  );
}

export type RoleChange =
  | {
      kind: "granted" | "revoked";
      role: string;
      actor: string;
      target: string;
      expiresAt: string | null;
    }
  | { kind: "mfa"; required: boolean; actor: string };

/**
 * Aviso de un cambio de permisos (IAM-04): a la persona afectada (`to`
 * "target") y a los administradores (`to` "admin", con enlace al equipo).
 */
export function securityAlertEmail(data: {
  change: RoleChange;
  to: "target" | "admin";
  siteUrl: string;
  locale: Locale;
}) {
  const c = emailCopy(data.locale).security;
  const ch = data.change;
  let subject: string;
  const lines: string[] = [];
  if (ch.kind === "mfa") {
    subject = c.subjectAdmin;
    lines.push(c.adminMfa(ch.actor, ch.required));
  } else {
    const role = c.roleName[ch.role] ?? ch.role;
    if (data.to === "target") {
      subject =
        ch.kind === "granted" ? c.subjectGranted(role) : c.subjectRevoked(role);
      lines.push(
        ch.kind === "granted"
          ? c.granted(role, ch.actor)
          : c.revoked(role, ch.actor),
      );
    } else {
      subject = c.subjectAdmin;
      lines.push(
        ch.kind === "granted"
          ? c.adminGranted(ch.actor, role, ch.target)
          : c.adminRevoked(ch.actor, role, ch.target),
      );
    }
    if (ch.kind === "granted" && ch.expiresAt)
      lines.push(
        c.until(
          new Intl.DateTimeFormat(intlLocale(data.locale), {
            dateStyle: "long",
            timeZone: "Europe/Madrid",
          }).format(new Date(ch.expiresAt)),
        ),
      );
  }
  return build(
    subject,
    <SecurityAlert
      locale={data.locale}
      subject={subject}
      lines={lines}
      actionUrl={
        data.to === "admin"
          ? `${base(data.siteUrl, data.locale)}/admin/usuarios`
          : null
      }
    />,
  );
}
