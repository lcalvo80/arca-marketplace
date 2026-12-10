import type { Locale } from "@/lib/i18n/locale";
import { emailCopy } from "./copy";
import { A, ButtonLink, EmailLayout, Heading, Quote, Text } from "./layout";

/*
 * Plantillas de correo de Glivik. Solo reciben datos ya preparados (textos y URL)
 * y el idioma de quien las recibe (C9).
 */

export function Welcome({
  locale,
  name,
  exploreUrl,
  creatorUrl,
}: {
  locale: Locale;
  name: string;
  exploreUrl: string;
  creatorUrl: string;
}) {
  const c = emailCopy(locale).welcome;
  return (
    <EmailLayout locale={locale} preview={c.preview}>
      <Heading>{c.heading(name)}</Heading>
      <Text>{c.lead}</Text>
      <ButtonLink href={exploreUrl}>{c.explore}</ButtonLink>
      <Text muted>
        {c.creatorBefore}
        <A href={creatorUrl}>{c.creatorLink}</A>.
      </Text>
    </EmailLayout>
  );
}

/** Plantilla de Supabase Auth: una sola, en español. */
export function SignInLink({
  url,
  firstTime,
}: {
  url: string;
  firstTime: boolean;
}) {
  return (
    <EmailLayout preview="Tu enlace para entrar en Glivik.">
      <Heading>
        {firstTime ? "Confirma tu correo" : "Tu enlace para entrar"}
      </Heading>
      <Text>
        {firstTime
          ? "Pulsa el botón para confirmar tu correo y entrar en Glivik."
          : "Pulsa el botón para entrar en Glivik. No necesitas contraseña."}
      </Text>
      <ButtonLink href={url}>Entrar en Glivik</ButtonLink>
      <Text muted>
        El enlace caduca en 1 hora y solo sirve una vez. Si no lo has pedido tú,
        ignora este correo.
      </Text>
    </EmailLayout>
  );
}

export function Purchase({
  locale,
  title,
  price,
  libraryUrl,
  orderUrl,
  consent,
}: {
  locale: Locale;
  title: string;
  price: string;
  libraryUrl: string;
  orderUrl: string;
  /** Lo que aceptó al pagar, para confirmarlo en soporte duradero (art. 98.7 TRLGDCU). */
  consent: PurchaseConsent | null;
}) {
  const c = emailCopy(locale).purchase;
  return (
    <EmailLayout locale={locale} preview={c.preview(title)}>
      <Heading>{c.heading}</Heading>
      <Text>
        <strong>{title}</strong>
      </Text>
      <Text muted>{c.vat(price)}</Text>
      <ButtonLink href={libraryUrl}>{c.library}</ButtonLink>
      <Text muted>
        {c.order} <A href={orderUrl}>{orderUrl}</A>
      </Text>
      {consent ? (
        <>
          <Text>
            <strong>{c.confirmation}</strong>
          </Text>
          {consent.waiverAt ? (
            <Text muted>{c.waiver(consent.waiverAt)}</Text>
          ) : null}
          {consent.terms && consent.refunds ? (
            <Text muted>{c.accepted(consent.terms, consent.refunds)}</Text>
          ) : null}
          <Text muted>{c.guarantee}</Text>
        </>
      ) : null}
      <Text muted>{c.receipt}</Text>
    </EmailLayout>
  );
}

/** Consentimientos del pedido, ya formateados para el correo. */
export type PurchaseConsent = {
  waiverAt: string | null;
  terms: string | null;
  refunds: string | null;
};

export function Sale({
  locale,
  title,
  net,
  salesUrl,
}: {
  locale: Locale;
  title: string;
  net: string;
  salesUrl: string;
}) {
  const c = emailCopy(locale).sale;
  return (
    <EmailLayout locale={locale} preview={c.preview(title)}>
      <Heading>{c.heading}</Heading>
      <Text>
        {c.leadBefore}
        <strong>{title}</strong>.
      </Text>
      <Text muted>{c.net(net)}</Text>
      <ButtonLink href={salesUrl}>{c.sales}</ButtonLink>
      <Text muted>{c.payout}</Text>
    </EmailLayout>
  );
}

export function ReviewResult({
  locale,
  title,
  version,
  approved,
  reason,
  url,
  kitUrl,
}: {
  locale: Locale;
  title: string;
  /** Kit de lanzamiento (solo al aprobar un artefacto nuevo). */
  kitUrl?: string;
  /** Solo si se revisaba una versión nueva. */
  version?: string;
  approved: boolean;
  reason?: string | null;
  url: string;
}) {
  const c = emailCopy(locale).review;
  const what = c.what(title, version);
  return (
    <EmailLayout locale={locale} preview={c.preview(what, approved)}>
      <Heading>{c.heading(approved)}</Heading>
      <Text>{c.lead(what, approved)}</Text>
      {!approved && reason ? (
        <>
          <Text muted>{c.reason}</Text>
          <Quote>{reason}</Quote>
        </>
      ) : null}
      <ButtonLink href={url}>{c.button(approved)}</ButtonLink>
      {approved ? (
        <Text muted>
          {kitUrl ? (
            <>
              {c.kitBefore}
              <A href={kitUrl}>{c.kitLink}</A>.
            </>
          ) : (
            c.share
          )}
        </Text>
      ) : (
        <Text muted>{c.fix}</Text>
      )}
    </EmailLayout>
  );
}

export function NewVersion({
  locale,
  title,
  version,
  changelog,
  libraryUrl,
  artifactUrl,
}: {
  locale: Locale;
  title: string;
  version: string;
  changelog: string | null;
  libraryUrl: string;
  artifactUrl: string;
}) {
  const c = emailCopy(locale).newVersion;
  return (
    <EmailLayout
      locale={locale}
      preview={c.preview(title, version)}
      footer={
        <>
          {c.footerBefore}
          <A href={artifactUrl}>{c.footerLink}</A>.
        </>
      }
    >
      <Heading>{c.heading(title)}</Heading>
      <Text>{c.available(version)}</Text>
      {changelog ? (
        <>
          <Text muted>{c.changes}</Text>
          <Quote>{changelog}</Quote>
        </>
      ) : null}
      <ButtonLink href={libraryUrl}>{c.library}</ButtonLink>
      <Text muted>
        {c.notYetBefore}
        <A href={artifactUrl}>{c.notYetLink}</A>.
      </Text>
    </EmailLayout>
  );
}

export function WeeklySummary({
  locale,
  name,
  sales,
  net,
  reviews,
  dashboardUrl,
  settingsUrl,
}: {
  locale: Locale;
  name: string;
  sales: number;
  /** Importes ya formateados, uno por moneda. */
  net: string[];
  reviews: number;
  dashboardUrl: string;
  settingsUrl: string;
}) {
  const c = emailCopy(locale).weekly;
  return (
    <EmailLayout
      locale={locale}
      preview={c.preview(sales)}
      footer={
        <>
          {c.footerBefore}
          <A href={settingsUrl}>{c.footerLink}</A>.
        </>
      }
    >
      <Heading>{c.heading(name)}</Heading>
      <Text>
        {c.sales} <strong>{sales}</strong>
      </Text>
      {net.length > 0 ? (
        <Text>
          {c.net} <strong>{net.join(" · ")}</strong>
        </Text>
      ) : null}
      <Text>
        {c.reviews} <strong>{reviews}</strong>
      </Text>
      <ButtonLink href={dashboardUrl}>{c.open}</ButtonLink>
    </EmailLayout>
  );
}

/**
 * Aviso de un caso de soporte (SUP-03). Solo lleva el número y un enlace: el
 * contenido del caso no viaja por correo.
 */
export function TicketUpdate({
  locale,
  number,
  kind,
  ticketUrl,
}: {
  locale: Locale;
  number: number;
  kind: "opened" | "reply" | "shared";
  ticketUrl: string | null;
}) {
  const c = emailCopy(locale).ticket;
  return (
    <EmailLayout locale={locale} preview={c.heading(number)}>
      <Heading>{c.heading(number)}</Heading>
      <Text>{c.lead(kind)}</Text>
      {ticketUrl ? (
        <ButtonLink href={ticketUrl}>{c.view}</ButtonLink>
      ) : (
        <Text muted>{c.keep}</Text>
      )}
    </EmailLayout>
  );
}

/**
 * Denuncias (MOD-05). «received»: acuse a quien denunció. «decided»: decisión
 * motivada a quien denunció. «creator»: aviso al creador cuando se actúa sobre
 * su producto; nunca dice quién denunció.
 */
export function ReportUpdate({
  locale,
  number,
  kind,
  artifactTitle,
  reason,
  decision,
  outcome,
  suspended,
  helpUrl,
  policyUrl,
  appealUrl,
}: {
  locale: Locale;
  number: number;
  kind: "received" | "decided" | "creator";
  artifactTitle: string;
  reason: string;
  decision: string | null;
  outcome: "resolved" | "dismissed" | null;
  suspended: boolean;
  helpUrl: string;
  policyUrl: string;
  /** Página del recurso (MOD-05): seis meses para recurrir. */
  appealUrl: string;
}) {
  const c = emailCopy(locale).report;
  const heading = c.heading(number, kind, artifactTitle);
  return (
    <EmailLayout locale={locale} preview={heading}>
      <Heading>{heading}</Heading>
      {kind === "received" ? (
        <>
          <Text>{c.received(artifactTitle, reason)}</Text>
          <Text muted>{c.keep}</Text>
        </>
      ) : kind === "decided" ? (
        <>
          <Text>
            {outcome === "resolved"
              ? c.acted(artifactTitle)
              : c.notFound(artifactTitle)}
            {suspended ? c.offSale : ""}
          </Text>
          {decision ? <Quote>{decision}</Quote> : null}
        </>
      ) : (
        <>
          <Text>
            {c.creator(artifactTitle, reason)}
            {suspended ? c.creatorSuspended : ""}
          </Text>
          {decision ? <Quote>{decision}</Quote> : null}
          <Text muted>
            {c.policyBefore}
            <A href={policyUrl}>{c.policyLink}</A>.
          </Text>
        </>
      )}
      {kind === "creator" ? (
        <Text muted>
          {c.creatorAppealBefore}
          <A href={appealUrl}>{c.appealLink}</A>
          {c.creatorAppealAfter}
        </Text>
      ) : kind === "decided" && outcome === "dismissed" ? (
        <Text muted>
          {c.reporterAppealBefore}
          <A href={appealUrl}>{c.appealLink}</A>
          {c.reporterAppealMiddle}
          <A href={helpUrl}>{c.helpLink}</A>
          {c.reporterAppealAfter(number)}
        </Text>
      ) : null}
    </EmailLayout>
  );
}

/**
 * Recurso contra una decisión de moderación (MOD-05). «received»: acuse con
 * el plazo de respuesta. «decided»: resultado motivado.
 */
export function AppealUpdate({
  locale,
  number,
  kind,
  artifactTitle,
  overturned,
  decision,
  appealUrl,
}: {
  locale: Locale;
  number: number;
  kind: "received" | "decided";
  artifactTitle: string;
  overturned: boolean;
  decision: string | null;
  appealUrl: string;
}) {
  const c = emailCopy(locale).appeal;
  return (
    <EmailLayout locale={locale} preview={c.heading(number)}>
      <Heading>{c.heading(number)}</Heading>
      {kind === "received" ? (
        <Text>{c.received(artifactTitle)}</Text>
      ) : (
        <>
          <Text>
            {overturned ? c.overturned(artifactTitle) : c.upheld(artifactTitle)}
          </Text>
          {decision ? <Quote>{decision}</Quote> : null}
        </>
      )}
      <ButtonLink href={appealUrl}>{c.view}</ButtonLink>
    </EmailLayout>
  );
}

/**
 * Aviso a quien tiene un producto que se ha suspendido por una denuncia
 * (MOD-05). No dice quién denunció.
 */
export function SuspendedForBuyer({
  locale,
  artifactTitle,
  urgent,
  ordersUrl,
}: {
  locale: Locale;
  artifactTitle: string;
  /** Motivos de seguridad (malware, datos personales, ilegal). */
  urgent: boolean;
  ordersUrl: string;
}) {
  const c = emailCopy(locale).suspended;
  return (
    <EmailLayout locale={locale} preview={c.subject(artifactTitle)}>
      <Heading>{c.subject(artifactTitle)}</Heading>
      <Text>{c.lead(artifactTitle)}</Text>
      {urgent ? <Text>{c.urgent}</Text> : null}
      <Text muted>{c.refund}</Text>
      <ButtonLink href={ordersUrl}>{c.orders}</ButtonLink>
    </EmailLayout>
  );
}

/** Aviso de un cambio de permisos del equipo (IAM-04). */
export function SecurityAlert({
  locale,
  subject,
  lines,
  actionUrl,
}: {
  locale: Locale;
  subject: string;
  lines: string[];
  actionUrl: string | null;
}) {
  const c = emailCopy(locale).security;
  return (
    <EmailLayout locale={locale} preview={subject}>
      <Heading>{subject}</Heading>
      {lines.map((line) => (
        <Text key={line}>{line}</Text>
      ))}
      <Text muted>{c.notYou}</Text>
      {actionUrl ? <ButtonLink href={actionUrl}>{c.audit}</ButtonLink> : null}
    </EmailLayout>
  );
}
