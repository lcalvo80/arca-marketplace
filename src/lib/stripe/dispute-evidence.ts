/*
 * Pruebas de una disputa (SUP-05). Lógica pura: a partir de lo que Glivik sabe
 * del pedido redacta los campos de `evidence` de Stripe. Van en inglés porque
 * las lee el banco de la persona compradora, no ella.
 *
 * Solo se cuentan hechos guardados (fechas, versiones de los textos aceptados,
 * descargas y devoluciones). Nada se inventa: si un dato no existe, el campo
 * se omite.
 */

import { siteConfig } from "@/config/site";

export type DisputeFacts = {
  dispute_id: string;
  order_id: string;
  amount_cents: number;
  currency: string;
  paid_at: string;
  terms_version: string | null;
  refunds_version: string | null;
  consented_at: string | null;
  waiver_accepted_at: string | null;
  artifact_title: string;
  artifact_slug: string;
  buyer_username: string;
  buyer_email: string | null;
  downloads: { at: string; version: string }[];
  refund_requests: {
    at: string;
    reason: string;
    status: string;
    remedy: string | null;
    amount_cents: number | null;
  }[];
  refunded_cents: number;
};

/** Campos de texto de `Stripe.DisputeUpdateParams.Evidence` que rellenamos. */
export type DisputeEvidence = {
  product_description: string;
  customer_name: string;
  customer_email_address?: string;
  service_date: string;
  access_activity_log?: string;
  refund_policy_disclosure?: string;
  refund_refusal_explanation: string;
  uncategorized_text: string;
};

/** Descargas que lista la base de datos como mucho (`dispute_facts`). */
export const DOWNLOADS_LIMIT = 50;

/** Límite de Stripe por campo de texto. */
const MAX_FIELD = 20_000;

function clip(text: string): string {
  return text.length <= MAX_FIELD ? text : `${text.slice(0, MAX_FIELD - 1)}…`;
}

function utc(iso: string): string {
  return `${new Date(iso).toISOString().replace("T", " ").slice(0, 16)} UTC`;
}

function money(cents: number, currency: string): string {
  return `${(cents / 100).toFixed(2)} ${currency}`;
}

function isFacts(value: unknown): value is DisputeFacts {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.dispute_id === "string" &&
    typeof v.order_id === "string" &&
    typeof v.paid_at === "string" &&
    typeof v.artifact_title === "string" &&
    Array.isArray(v.downloads) &&
    Array.isArray(v.refund_requests)
  );
}

/** Identificador de disputa de Stripe (`dp_…` o `du_…`), como en la base de datos. */
export function isDisputeId(value: string): boolean {
  return /^(dp|du)_[A-Za-z0-9]+$/.test(value) && value.length <= 100;
}

/** Valida lo que devuelve la base de datos (jsonb) antes de usarlo. */
export function parseDisputeFacts(value: unknown): DisputeFacts | null {
  return isFacts(value) ? value : null;
}

export function buildDisputeEvidence(
  facts: DisputeFacts,
  siteUrl: string,
): DisputeEvidence {
  const url = `${siteUrl.replace(/\/$/, "")}/a/${facts.artifact_slug}`;
  const evidence: DisputeEvidence = {
    product_description: clip(
      `Digital product: "${facts.artifact_title}", a downloadable AI artifact sold on the ${siteConfig.name} marketplace (${url}). ` +
        `Order ${facts.order_id}, paid ${utc(facts.paid_at)}, ${money(facts.amount_cents, facts.currency)}. ` +
        "Access is delivered immediately after payment through the buyer's account library.",
    ),
    customer_name: facts.buyer_username,
    service_date: facts.paid_at.slice(0, 10),
    refund_refusal_explanation: clip(refundText(facts)),
    uncategorized_text: clip(summary(facts)),
  };
  if (facts.buyer_email) evidence.customer_email_address = facts.buyer_email;
  if (facts.downloads.length > 0) {
    evidence.access_activity_log = clip(
      [
        `Downloads by the buyer's account after purchase (${facts.downloads.length}${facts.downloads.length >= DOWNLOADS_LIMIT ? " or more" : ""}):`,
        ...facts.downloads.map((d) => `- ${utc(d.at)}: version ${d.version}`),
      ].join("\n"),
    );
  }
  const disclosure = disclosureText(facts);
  if (disclosure) evidence.refund_policy_disclosure = clip(disclosure);
  return evidence;
}

function disclosureText(facts: DisputeFacts): string | null {
  const lines: string[] = [];
  if (facts.consented_at) {
    const versions = [
      facts.terms_version
        ? `terms of service version ${facts.terms_version}`
        : null,
      facts.refunds_version
        ? `refund policy version ${facts.refunds_version}`
        : null,
    ].filter(Boolean);
    lines.push(
      `Before paying, the buyer accepted ${versions.length > 0 ? versions.join(" and ") : "the terms of sale"} on ${utc(facts.consented_at)}.`,
    );
  }
  if (facts.waiver_accepted_at) {
    lines.push(
      `On ${utc(facts.waiver_accepted_at)} the buyer expressly requested immediate access to the digital content and acknowledged losing the right of withdrawal once access starts.`,
    );
  }
  return lines.length > 0 ? lines.join(" ") : null;
}

function refundText(facts: DisputeFacts): string {
  if (facts.refund_requests.length === 0) {
    return "The buyer did not request a refund through the order page before opening the dispute.";
  }
  const parts = facts.refund_requests.map((r) => {
    const amount =
      r.amount_cents !== null
        ? `, ${money(r.amount_cents, facts.currency)}`
        : "";
    return `- ${utc(r.at)}: reason "${r.reason}", status "${r.status}"${r.remedy ? `, decision "${r.remedy}"` : ""}${amount}`;
  });
  const refunded =
    facts.refunded_cents > 0
      ? ` Already refunded: ${money(facts.refunded_cents, facts.currency)}.`
      : "";
  return `Refund requests made by the buyer:\n${parts.join("\n")}${refunded}`;
}

function summary(facts: DisputeFacts): string {
  const first = facts.downloads[0];
  const downloads = first
    ? `The buyer downloaded the product ${facts.downloads.length}${facts.downloads.length >= DOWNLOADS_LIMIT ? "+" : ""} time(s), first on ${utc(first.at)}.`
    : "No download is recorded for this order.";
  return `${siteConfig.name} marketplace order ${facts.order_id} for "${facts.artifact_title}". ${downloads}`;
}
