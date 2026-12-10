/*
 * Conciliación diaria con Stripe (PAY-05). Compara lo que dice Stripe de cada
 * pago con lo que dicen el pedido y el libro contable, y devuelve las
 * diferencias. No corrige nada: cada diferencia es una incidencia que
 * finanzas revisa y cierra con evidencia.
 *
 * Funciones puras (sin Stripe ni base de datos) para poder probarlas.
 */

/** Un pago tal como lo ve Stripe (un PaymentIntent y su último cargo). */
export type StripePayment = {
  paymentIntentId: string;
  /** Segundos desde 1970 (como en la API de Stripe). */
  created: number;
  succeeded: boolean;
  amount: number;
  currency: string;
  /** Total devuelto hasta ahora (`charge.amount_refunded`). */
  refunded: number;
  /** Lo que se quedó el creador: transferido − recuperado, o null si no hay transferencia. */
  transferNet: number | null;
  disputeIds: string[];
  orderId: string | null;
};

/** Un pedido y lo que de él dice el libro contable. */
export type LedgerOrder = {
  orderId: string;
  paymentIntentId: string;
  status: string;
  amountCents: number;
  currency: string;
  refundedCents: number;
  statusChangedAt: string;
  ledgerSaleCents: number;
  ledgerRefundCents: number;
  ledgerTransferCents: number;
  ledgerDisputes: string[];
};

export const RECONCILIATION_KINDS = [
  "missed_webhook",
  "unconfirmed_payment",
  "charge_without_order",
  "order_without_charge",
  "amount_mismatch",
  "currency_mismatch",
  "missing_sale",
  "refund_mismatch",
  "transfer_mismatch",
  "missing_dispute",
  "payout_failed",
] as const;
export type ReconciliationKind = (typeof RECONCILIATION_KINDS)[number];

export type Finding = {
  key: string;
  kind: ReconciliationKind;
  order_id?: string;
  ref: string;
  expected?: number;
  actual?: number;
  detail?: string;
  /** Reciente: puede ser un aviso que aún no ha llegado («en espera»). */
  young?: boolean;
  /** La propia tarea ya lo arregló: queda como resuelta, con esta constancia. */
  resolution?: string;
};

/** Estados en los que el pedido ya cuenta como cobrado. */
const CHARGED = new Set(["paid", "refund_pending", "refunded", "disputed"]);
/** Margen para que lleguen los avisos de Stripe antes de abrir la incidencia. */
export const GRACE_MS = 24 * 60 * 60 * 1000;

/** Días hacia atrás que revisa cada ejecución (se solapan, por si un día falla). */
export const WINDOW_DAYS = 3;

export function windowStart(now: Date, days = WINDOW_DAYS): Date {
  return new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
}

function finding(
  kind: ReconciliationKind,
  ref: string,
  rest: Omit<Finding, "key" | "kind" | "ref"> & { suffix?: string },
): Finding {
  const { suffix, ...data } = rest;
  return {
    key: `${kind}:${ref}${suffix ? `:${suffix}` : ""}`,
    kind,
    ref,
    ...data,
  };
}

/**
 * Compara cada pago revisado. `refs` son todos los pagos revisados en esta
 * ejecución (los de Stripe, los cobrados en la base y los de incidencias
 * abiertas); para cada uno se mira lo que haya en cada lado.
 */
export function comparePayments(
  refs: Iterable<string>,
  payments: ReadonlyMap<string, StripePayment>,
  orders: ReadonlyMap<string, LedgerOrder>,
  now: Date,
): Finding[] {
  const findings: Finding[] = [];
  const recent = (...times: number[]) =>
    times.some((t) => now.getTime() - t < GRACE_MS);

  for (const ref of new Set(refs)) {
    const payment = payments.get(ref);
    const order = orders.get(ref);
    const paidInStripe = payment?.succeeded === true;
    const chargedHere = order ? CHARGED.has(order.status) : false;
    const changed = order ? Date.parse(order.statusChangedAt) : Number.NaN;
    const created = payment ? payment.created * 1000 : Number.NaN;

    if (paidInStripe && !order) {
      findings.push(
        finding("charge_without_order", ref, {
          expected: payment.amount,
          detail: payment.orderId
            ? `Stripe cobró el pedido ${payment.orderId}, pero ese pedido no tiene este pago.`
            : "Stripe cobró un pago que no corresponde a ningún pedido.",
          young: recent(created),
        }),
      );
      continue;
    }
    if (!order) continue;

    if (chargedHere && !paidInStripe) {
      findings.push(
        finding("order_without_charge", ref, {
          order_id: order.orderId,
          actual: order.amountCents,
          detail: payment
            ? "El pedido figura como cobrado pero el pago no se completó en Stripe."
            : "El pedido figura como cobrado pero Stripe no tiene ese pago.",
          young: recent(changed),
        }),
      );
      continue;
    }
    if (!payment || !paidInStripe) continue;

    if (!chargedHere) {
      findings.push(
        finding("unconfirmed_payment", ref, {
          order_id: order.orderId,
          expected: payment.amount,
          detail: `Stripe cobró, pero el pedido sigue en «${order.status}».`,
          young: recent(created, changed),
        }),
      );
      continue;
    }

    const young = recent(created, changed);
    if (payment.amount !== order.amountCents) {
      findings.push(
        finding("amount_mismatch", ref, {
          order_id: order.orderId,
          expected: payment.amount,
          actual: order.amountCents,
          detail: "Stripe cobró un importe distinto del pedido.",
          young,
        }),
      );
    }
    if (payment.currency.toUpperCase() !== order.currency.toUpperCase()) {
      findings.push(
        finding("currency_mismatch", ref, {
          order_id: order.orderId,
          detail: `Stripe cobró en ${payment.currency.toUpperCase()} y el pedido está en ${order.currency}.`,
          young,
        }),
      );
    }
    if (order.ledgerSaleCents !== payment.amount) {
      findings.push(
        finding("missing_sale", ref, {
          order_id: order.orderId,
          expected: payment.amount,
          actual: order.ledgerSaleCents,
          detail:
            order.ledgerSaleCents === 0
              ? "El libro no tiene el asiento de esta venta."
              : "El asiento de venta no coincide con lo cobrado.",
          young,
        }),
      );
    }
    if (
      payment.refunded !== order.refundedCents ||
      order.ledgerRefundCents !== order.refundedCents
    ) {
      findings.push(
        finding("refund_mismatch", ref, {
          order_id: order.orderId,
          expected: payment.refunded,
          actual: order.ledgerRefundCents,
          detail: `Devuelto según Stripe: ${payment.refunded}; según el pedido: ${order.refundedCents}; según el libro: ${order.ledgerRefundCents} (céntimos).`,
          young,
        }),
      );
    }
    if (
      payment.transferNet !== null &&
      payment.transferNet !== order.ledgerTransferCents
    ) {
      findings.push(
        finding("transfer_mismatch", ref, {
          order_id: order.orderId,
          expected: payment.transferNet,
          actual: order.ledgerTransferCents,
          detail:
            "Lo que se quedó el creador en Stripe no coincide con el libro (comisión, IVA o recuperación).",
          young,
        }),
      );
    }
    const known = new Set(order.ledgerDisputes);
    for (const dispute of payment.disputeIds) {
      if (known.has(dispute)) continue;
      findings.push(
        finding("missing_dispute", ref, {
          suffix: dispute,
          order_id: order.orderId,
          detail: `La disputa ${dispute} de Stripe no está en el libro.`,
          young,
        }),
      );
    }
  }
  return findings;
}

/** Una transferencia de Stripe a tu banco que falló. */
export function payoutFindings(
  payouts: readonly {
    id: string;
    status: string;
    amount: number;
    failureCode?: string | null;
  }[],
): Finding[] {
  return payouts
    .filter((p) => p.status === "failed")
    .map((p) =>
      finding("payout_failed", p.id, {
        expected: p.amount,
        detail: `La transferencia de Stripe a tu banco falló (${p.failureCode ?? "sin motivo"}).`,
      }),
    );
}

/** Un pedido con el pago a medias desde hace más de una hora. */
export type StuckOrder = {
  id: string;
  status: string;
  sessionId: string | null;
};

/** Lo que Stripe dice de la sesión de pago de un pedido atascado. */
export type SessionState =
  { state: "paid" } | { state: "expired" } | { state: "open" };

export type ReconcileDeps = {
  start(since: Date): Promise<string>;
  stuckOrders(): Promise<StuckOrder[]>;
  sessionState(sessionId: string): Promise<SessionState>;
  /** Confirma el pago por el mismo camino que el aviso de Stripe (idempotente). */
  confirmFromSession(sessionId: string): Promise<{ paymentIntentId: string }>;
  expireOrder(orderId: string): Promise<void>;
  /** Pagos con cargos en la ventana. */
  recentPayments(since: Date): Promise<StripePayment[]>;
  /** Pagos sueltos (cobrados en la base o con incidencia abierta). */
  paymentsByRef(refs: string[]): Promise<StripePayment[]>;
  extraRefs(since: Date): Promise<string[]>;
  orders(refs: string[]): Promise<LedgerOrder[]>;
  recentPayouts(since: Date): Promise<
    {
      id: string;
      status: string;
      amount: number;
      failureCode?: string | null;
    }[]
  >;
  finish(input: {
    run: string;
    findings: Finding[];
    checked: string[];
    recovered: number;
    failure: string | null;
  }): Promise<number>;
};

export type ReconcileResult = {
  checked: number;
  recovered: number;
  found: number;
  open: number;
  failures: string[];
};

/** Como mucho, pagos sueltos que se consultan uno a uno en cada ejecución. */
export const MAX_SINGLE_LOOKUPS = 200;

function message(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/**
 * Una ejecución completa: primero recupera los pagos atascados (por si se
 * perdió el aviso de Stripe) y después compara. Un fallo en un pedido no
 * para el resto; queda en `failures` y en el registro de la ejecución.
 */
export async function runReconciliation(
  deps: ReconcileDeps,
  now: Date,
): Promise<ReconcileResult> {
  const since = windowStart(now);
  const run = await deps.start(since);
  const findings: Finding[] = [];
  const failures: string[] = [];
  let recovered = 0;

  // 1. Pagos atascados (ORD-04).
  for (const order of await deps.stuckOrders()) {
    try {
      if (!order.sessionId) {
        if (order.status === "pending") {
          await deps.expireOrder(order.id);
          recovered += 1;
        }
        continue;
      }
      const session = await deps.sessionState(order.sessionId);
      if (session.state === "expired") {
        await deps.expireOrder(order.id);
        recovered += 1;
      } else if (session.state === "paid") {
        const { paymentIntentId } = await deps.confirmFromSession(
          order.sessionId,
        );
        recovered += 1;
        findings.push(
          finding("missed_webhook", paymentIntentId, {
            order_id: order.id,
            detail: `El pedido seguía en «${order.status}» aunque Stripe lo había cobrado.`,
            resolution:
              "Pago confirmado desde Stripe por la conciliación: el aviso no había llegado.",
          }),
        );
      }
    } catch (error) {
      failures.push(`Pedido ${order.id}: ${message(error)}`);
    }
  }

  // 2. Comparar pagos.
  const payments = new Map<string, StripePayment>();
  const checked: string[] = [];
  try {
    for (const p of await deps.recentPayments(since)) {
      // Varios cargos de un mismo pago (reintentos): cuenta el que salió bien.
      const prev = payments.get(p.paymentIntentId);
      if (!prev || (!prev.succeeded && p.succeeded))
        payments.set(p.paymentIntentId, p);
    }
    const extra = (await deps.extraRefs(since)).filter(
      (ref) => !payments.has(ref),
    );
    const single = extra.slice(0, MAX_SINGLE_LOOKUPS);
    if (extra.length > single.length)
      failures.push(
        `Quedan ${extra.length - single.length} pagos sin revisar: se revisan en la siguiente ejecución.`,
      );
    for (const p of await deps.paymentsByRef(single))
      payments.set(p.paymentIntentId, p);

    const refs = [...payments.keys(), ...single];
    const orders = new Map(
      (await deps.orders([...new Set(refs)])).map((o) => [
        o.paymentIntentId,
        o,
      ]),
    );
    findings.push(...comparePayments(refs, payments, orders, now));
    checked.push(...new Set(refs));
  } catch (error) {
    failures.push(`Comparar pagos: ${message(error)}`);
  }

  // 3. Transferencias de Stripe a tu banco.
  try {
    const payouts = await deps.recentPayouts(since);
    findings.push(...payoutFindings(payouts));
    checked.push(...payouts.map((p) => p.id));
  } catch (error) {
    failures.push(`Transferencias a tu banco: ${message(error)}`);
  }

  const open = await deps.finish({
    run,
    findings,
    checked,
    recovered,
    failure: failures.length ? failures.join(" · ").slice(0, 500) : null,
  });
  return {
    checked: checked.length,
    recovered,
    found: findings.length,
    open,
    failures,
  };
}
