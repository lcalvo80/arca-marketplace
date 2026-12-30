import { createTranslator } from "next-intl";
import { describe, expect, it, vi } from "vitest";
import en from "../../../messages/en.json";
import es from "../../../messages/es.json";
import { reportSchema } from "@/lib/moderation/reports";
import { refundRequestSchema } from "@/lib/purchase/refunds";
import {
  contactEmailSchema,
  newTicketSchema,
  replySchema,
} from "@/lib/support/tickets";
import { actionTexts } from "./action-errors";

let locale: "es" | "en" = "es";
vi.mock("next-intl/server", () => ({
  getLocale: async () => locale,
  getTranslations: async (namespace: "actionErrors") =>
    createTranslator({
      locale,
      messages: locale === "es" ? es : en,
      namespace,
    }),
}));

const LONG = "x".repeat(6000);
const ID = "0b000000-0000-4000-a000-000000000001";

/** Cada error que puede devolver un formulario de comprador. */
function codes(): string[] {
  const results = [
    newTicketSchema.safeParse({ category: "x", subject: "", message: "" }),
    newTicketSchema.safeParse({
      category: "other",
      subject: LONG,
      message: LONG,
    }),
    contactEmailSchema.safeParse("no"),
    replySchema.safeParse({ ticketId: ID, message: "", internal: false }),
    replySchema.safeParse({ ticketId: ID, message: LONG, internal: false }),
    refundRequestSchema.safeParse({
      orderId: ID,
      reason: "other",
      details: "",
    }),
    refundRequestSchema.safeParse({
      orderId: ID,
      reason: "other",
      details: LONG,
    }),
    reportSchema.safeParse({
      artifactId: "x",
      reason: "x",
      details: "",
      evidence: "http://x",
    }),
    reportSchema.safeParse({
      artifactId: ID,
      reason: "copyright",
      details: "x".repeat(30),
      evidence: "",
    }),
  ];
  return results.flatMap((r) => r.error?.issues.map((i) => i.message) ?? []);
}

describe("actionTexts", () => {
  it.each(["es", "en"] as const)(
    "todos los errores de los formularios tienen texto en %s",
    async (language) => {
      locale = language;
      const { issue, t } = await actionTexts();
      const all = codes();
      expect(all.length).toBeGreaterThan(12);
      for (const message of all)
        expect(issue({ issues: [{ message }] }), message).not.toBe(
          t("invalid"),
        );
    },
  );

  it("pone el límite en el texto", async () => {
    locale = "en";
    const { issue } = await actionTexts();
    expect(issue({ issues: [{ message: "maxChars:80" }] })).toBe(
      "At most 80 characters.",
    );
    expect(issue(undefined)).toBe("That isn't valid.");
  });

  it("traduce los avisos de la base de datos", async () => {
    locale = "en";
    const english = await actionTexts();
    expect(english.db("Ya has recurrido esta decisión", "x")).toBe(
      "You've already appealed this decision.",
    );
    expect(english.db("Una frase nueva", "Generic")).toBe("Generic");
    locale = "es";
    const spanish = await actionTexts();
    expect(spanish.db("Una frase nueva", "Genérico")).toBe("Una frase nueva");
  });
});
