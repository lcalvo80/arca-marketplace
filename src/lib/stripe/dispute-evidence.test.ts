import { describe, expect, it } from "vitest";
import {
  buildDisputeEvidence,
  DOWNLOADS_LIMIT,
  isDisputeId,
  parseDisputeFacts,
  type DisputeFacts,
} from "./dispute-evidence";

const base: DisputeFacts = {
  dispute_id: "dp_123",
  order_id: "c0000000-0000-4000-a000-000000000001",
  amount_cents: 1200,
  currency: "EUR",
  paid_at: "2026-12-01T10:15:00.000Z",
  terms_version: "2026-11",
  refunds_version: "2026-11",
  consented_at: "2026-12-01T10:14:00.000Z",
  waiver_accepted_at: "2026-12-01T10:14:00.000Z",
  artifact_title: "Panel de ventas",
  artifact_slug: "panel-ventas",
  buyer_username: "ana_compra",
  buyer_email: "ana@example.com",
  downloads: [
    { at: "2026-12-01T10:20:00.000Z", version: "1.0.0" },
    { at: "2026-12-03T08:00:00.000Z", version: "1.0.1" },
  ],
  refund_requests: [],
  refunded_cents: 0,
};

describe("buildDisputeEvidence (SUP-05)", () => {
  it("redacta producto, fecha, descargas y textos aceptados", () => {
    const e = buildDisputeEvidence(base, "https://glivik.test/");
    expect(e.product_description).toContain('"Panel de ventas"');
    expect(e.product_description).toContain(
      "https://glivik.test/a/panel-ventas",
    );
    expect(e.product_description).toContain("12.00 EUR");
    expect(e.service_date).toBe("2026-12-01");
    expect(e.customer_email_address).toBe("ana@example.com");
    expect(e.customer_name).toBe("ana_compra");
    expect(e.access_activity_log).toContain(
      "2026-12-01 10:20 UTC: version 1.0.0",
    );
    expect(e.access_activity_log).toContain("(2)");
    expect(e.refund_policy_disclosure).toContain(
      "terms of service version 2026-11",
    );
    expect(e.refund_policy_disclosure).toContain("right of withdrawal");
    expect(e.refund_refusal_explanation).toContain("did not request a refund");
    expect(e.uncategorized_text).toContain("first on 2026-12-01 10:20 UTC");
  });

  it("nombra la marca actual, nunca la antigua, en lo que lee el banco", () => {
    const e = buildDisputeEvidence(base, "https://glivik.test/");
    expect(e.product_description).toContain("sold on the Glivik marketplace");
    expect(e.uncategorized_text).toMatch(/^Glivik marketplace order /);
    expect(JSON.stringify(e)).not.toMatch(/\barca\b/i);
  });

  it("omite lo que no consta en lugar de inventarlo", () => {
    const e = buildDisputeEvidence(
      {
        ...base,
        buyer_email: null,
        downloads: [],
        consented_at: null,
        waiver_accepted_at: null,
      },
      "https://glivik.test",
    );
    expect(e.customer_email_address).toBeUndefined();
    expect(e.access_activity_log).toBeUndefined();
    expect(e.refund_policy_disclosure).toBeUndefined();
    expect(e.uncategorized_text).toContain("No download is recorded");
  });

  it("cuenta las devoluciones pedidas y lo ya devuelto", () => {
    const e = buildDisputeEvidence(
      {
        ...base,
        refund_requests: [
          {
            at: "2026-12-02T09:00:00.000Z",
            reason: "not_conforming",
            status: "rejected",
            remedy: "rejected",
            amount_cents: null,
          },
          {
            at: "2026-12-04T09:00:00.000Z",
            reason: "other",
            status: "refunded",
            remedy: "price_reduction",
            amount_cents: 300,
          },
        ],
        refunded_cents: 300,
      },
      "https://glivik.test",
    );
    expect(e.refund_refusal_explanation).toContain('reason "not_conforming"');
    expect(e.refund_refusal_explanation).toContain(", 3.00 EUR");
    expect(e.refund_refusal_explanation).toContain(
      "Already refunded: 3.00 EUR",
    );
  });

  it("avisa cuando hay más descargas de las listadas", () => {
    const downloads = Array.from({ length: DOWNLOADS_LIMIT }, () => ({
      at: "2026-12-05T00:00:00.000Z",
      version: "1.0.0",
    }));
    const e = buildDisputeEvidence(
      { ...base, downloads },
      "https://glivik.test",
    );
    expect(e.access_activity_log).toContain(`(${DOWNLOADS_LIMIT} or more)`);
  });
});

describe("parseDisputeFacts", () => {
  it("acepta los datos de la base y rechaza lo que no encaja", () => {
    expect(parseDisputeFacts(base)).toEqual(base);
    expect(parseDisputeFacts(null)).toBeNull();
    expect(parseDisputeFacts({ dispute_id: "dp_1" })).toBeNull();
  });
});

describe("isDisputeId", () => {
  it("solo acepta identificadores de disputa de Stripe", () => {
    expect(isDisputeId("dp_1AbC")).toBe(true);
    expect(isDisputeId("du_9xyz")).toBe(true);
    expect(isDisputeId("pi_123")).toBe(false);
    expect(isDisputeId("dp_1; drop")).toBe(false);
    expect(isDisputeId("")).toBe(false);
  });
});
