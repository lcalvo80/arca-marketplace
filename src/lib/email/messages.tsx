import { render } from "@react-email/render";
import type { ReactElement } from "react";
import {
  AppealUpdate,
  NewVersion,
  Purchase,
  ReportUpdate,
  ReviewResult,
  Sale,
  SignInLink,
  SuspendedForBuyer,
  TicketUpdate,
  WeeklySummary,
  Welcome,
} from "@/emails/templates";
import { formatPrice, type Currency } from "@/lib/format";
import { reasonLabel } from "@/lib/moderation/reports";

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

function base(siteUrl: string): string {
  return siteUrl.replace(/\/$/, "");
}

export function welcomeEmail(data: { name: string; siteUrl: string }) {
  const site = base(data.siteUrl);
  return build(
    "Te damos la bienvenida a Arca",
    <Welcome
      name={data.name}
      exploreUrl={`${site}/explore`}
      creatorUrl={`${site}/onboarding/creador`}
    />,
  );
}

/**
 * Plantillas de acceso para Supabase Auth (enlace mágico y confirmación). Se
 * generan con la URL `{{ .ConfirmationURL }}`, que Supabase sustituye al enviar.
 */
export function signInTemplate(firstTime: boolean) {
  return build(
    firstTime ? "Confirma tu correo en Arca" : "Tu enlace para entrar en Arca",
    <SignInLink url="{{ .ConfirmationURL }}" firstTime={firstTime} />,
  );
}

export function purchaseEmail(data: {
  title: string;
  amountCents: number;
  currency: Currency;
  orderId: string;
  siteUrl: string;
}) {
  const site = base(data.siteUrl);
  return build(
    `Gracias por tu compra: ${data.title}`,
    <Purchase
      title={data.title}
      price={formatPrice(data.amountCents, data.currency)}
      libraryUrl={`${site}/library`}
      orderUrl={`${site}/pedidos/${data.orderId}`}
    />,
  );
}

export function saleEmail(data: {
  title: string;
  netCents: number;
  currency: Currency;
  siteUrl: string;
}) {
  return build(
    `Has vendido ${data.title}`,
    <Sale
      title={data.title}
      net={formatPrice(Math.max(0, data.netCents), data.currency)}
      salesUrl={`${base(data.siteUrl)}/dashboard/ventas`}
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
}) {
  const site = base(data.siteUrl);
  const what = data.version
    ? `La versión ${data.version} de ${data.title}`
    : data.title;
  return build(
    data.approved ? `Publicado: ${what}` : `Necesita cambios: ${what}`,
    <ReviewResult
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
}) {
  const site = base(data.siteUrl);
  return build(
    `Versión nueva de ${data.title} (${data.version})`,
    <NewVersion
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
}) {
  const site = base(data.siteUrl);
  return build(
    "Tu semana en Arca",
    <WeeklySummary
      name={data.name}
      sales={data.sales}
      net={data.net.map((n) => formatPrice(n.cents, n.currency))}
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
}) {
  const site = base(data.siteUrl);
  const subject =
    data.kind === "opened"
      ? `Hemos recibido tu caso #${data.number}`
      : data.kind === "shared"
        ? `Caso #${data.number}: te pedimos ayuda`
        : `Respuesta en tu caso #${data.number}`;
  return build(
    subject,
    <TicketUpdate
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
}) {
  const site = base(data.siteUrl);
  const subject =
    data.kind === "received"
      ? `Hemos recibido tu denuncia #${data.number}`
      : data.kind === "decided"
        ? `Decisión sobre tu denuncia #${data.number}`
        : `Aviso de moderación sobre «${data.artifactTitle}»`;
  return build(
    subject,
    <ReportUpdate
      number={data.number}
      kind={data.kind}
      artifactTitle={data.artifactTitle}
      reason={reasonLabel(data.reason)}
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
}) {
  const site = base(data.siteUrl);
  return build(
    data.kind === "received"
      ? `Hemos recibido tu recurso (denuncia #${data.number})`
      : `Decisión sobre tu recurso (denuncia #${data.number})`,
    <AppealUpdate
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
}) {
  const site = base(data.siteUrl);
  return build(
    `Aviso sobre «${data.artifactTitle}»`,
    <SuspendedForBuyer
      artifactTitle={data.artifactTitle}
      urgent={SAFETY_REASONS.has(data.reason)}
      ordersUrl={`${site}/pedidos`}
    />,
  );
}
