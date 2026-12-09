import { z } from "zod";
import type { Database } from "@/lib/supabase/database.types";

/*
 * Casos de soporte (SUP-02, SUP-03, VEN-06). Validación de formularios y
 * lectura de los mensajes que devuelve `ticket_detail`. Sin dependencias de
 * servidor para poder probarlo.
 */

type Enums = Database["public"]["Enums"];
export type TicketCategory = Enums["ticket_category"];
export type TicketStatus = Enums["ticket_status"];
export type TicketPriority = Enums["ticket_priority"];
export type TicketAuthor = Enums["ticket_author"];

export const TICKET_CATEGORIES = [
  "purchase",
  "download",
  "compatibility",
  "security",
  "tax",
  "withdrawal",
  "refund",
  "other",
] as const satisfies readonly TicketCategory[];

export const TICKET_STATUSES = [
  "open",
  "assigned",
  "waiting",
  "resolved",
  "closed",
] as const satisfies readonly TicketStatus[];

export const TICKET_PRIORITIES = [
  "low",
  "normal",
  "high",
  "urgent",
] as const satisfies readonly TicketPriority[];

/** Etiquetas del panel de soporte (solo en español, como el resto de administración). */
export const PRIORITY_LABEL: Record<TicketPriority, string> = {
  low: "Baja",
  normal: "Normal",
  high: "Alta",
  urgent: "Urgente",
};

export const SUBJECT_MAX = 140;
export const MESSAGE_MAX = 5000;

const uuid = z
  .uuid()
  .optional()
  .or(z.literal("").transform(() => undefined));

export const newTicketSchema = z.object({
  category: z.enum(TICKET_CATEGORIES, { error: "Elige un tema." }),
  subject: z
    .string()
    .trim()
    .min(3, "Escribe un asunto.")
    .max(SUBJECT_MAX, `El asunto tiene como máximo ${SUBJECT_MAX} caracteres.`),
  message: z
    .string()
    .trim()
    .min(10, "Explica qué pasa (al menos 10 caracteres).")
    .max(
      MESSAGE_MAX,
      `El mensaje tiene como máximo ${MESSAGE_MAX} caracteres.`,
    ),
  artifactId: uuid,
  versionId: uuid,
  orderId: uuid,
});

export const contactEmailSchema = z.email("Escribe un correo válido.");

export const replySchema = z.object({
  ticketId: z.uuid(),
  message: z
    .string()
    .trim()
    .min(1, "Escribe un mensaje.")
    .max(
      MESSAGE_MAX,
      `El mensaje tiene como máximo ${MESSAGE_MAX} caracteres.`,
    ),
  internal: z.boolean(),
});

export type TicketMessage = {
  id: string;
  role: TicketAuthor;
  body: string;
  internal: boolean;
  at: string;
  name: string | null;
};

const messageSchema = z.object({
  id: z.union([z.string(), z.number()]).transform(String),
  role: z.enum(["requester", "creator", "support", "system"]),
  body: z.string(),
  internal: z.boolean(),
  at: z.string(),
  name: z.string().nullable(),
});

/** Mensajes del hilo; descarta lo que no tenga la forma esperada. */
export function parseMessages(value: unknown): TicketMessage[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    const parsed = messageSchema.safeParse(item);
    return parsed.success ? [parsed.data] : [];
  });
}

/** Un caso abierto, asignado o en espera sigue vivo; resuelto y cerrado, no. */
export function isActive(status: TicketStatus): boolean {
  return status !== "resolved" && status !== "closed";
}
