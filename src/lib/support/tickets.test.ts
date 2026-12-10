import { describe, expect, it } from "vitest";
import {
  isActive,
  newTicketSchema,
  parseMessages,
  replySchema,
} from "./tickets";

describe("casos de soporte", () => {
  it("valida el formulario de un caso nuevo", () => {
    const ok = newTicketSchema.safeParse({
      category: "download",
      subject: "  No descarga ",
      message: "Al pulsar descargar aparece un error.",
      artifactId: "",
    });
    expect(ok.success).toBe(true);
    expect(ok.data?.subject).toBe("No descarga");
    expect(ok.data?.artifactId).toBeUndefined();
    expect(
      newTicketSchema.safeParse({
        category: "x",
        subject: "abc",
        message: "0123456789",
      }).success,
    ).toBe(false);
    expect(
      newTicketSchema.safeParse({
        category: "other",
        subject: "abc",
        message: "corto",
      }).success,
    ).toBe(false);
  });

  it("no acepta respuestas vacías", () => {
    expect(
      replySchema.safeParse({
        ticketId: "15a00000-0000-4000-a000-000000000001",
        message: "   ",
        internal: false,
      }).success,
    ).toBe(false);
  });

  it("lee los mensajes del hilo y descarta los mal formados", () => {
    const messages = parseMessages([
      {
        id: 1,
        role: "support",
        body: "Hola",
        internal: false,
        at: "2026-12-09",
        name: "Soporte de Glivik",
      },
      { id: "2", role: "otro", body: "x" },
      "basura",
    ]);
    expect(messages).toHaveLength(1);
    expect(messages[0]?.role).toBe("support");
    expect(parseMessages(null)).toEqual([]);
  });

  it("distingue casos vivos y terminados", () => {
    expect(isActive("waiting")).toBe(true);
    expect(isActive("resolved")).toBe(false);
  });
});
