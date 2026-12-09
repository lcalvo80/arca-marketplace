"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { redirect } from "@/i18n/navigation";
import { notifyTicket } from "@/lib/email/notify";
import { toLocale } from "@/lib/i18n/locale";
import { limitByIp, limitByUser } from "@/lib/security/limit";
import { RATE_LIMITS } from "@/lib/security/rate-limit";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import {
  contactEmailSchema,
  newTicketSchema,
  replySchema,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
} from "@/lib/support/tickets";

export type TicketState = {
  ok: boolean;
  message?: string;
  error?: string;
  number?: number;
};

async function session() {
  const supabase = await createClient();
  if (!supabase) return null;
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  return userId ? { supabase, userId } : null;
}

/** Traduce los códigos de la base de datos a un mensaje para la persona. */
function dbError(error: { code?: string; message: string }): string {
  switch (error.code) {
    case "53400":
      return "Has abierto muchos casos seguidos. Espera un poco.";
    case "55000":
      return "Este caso está cerrado. Abre uno nuevo si lo necesitas.";
    case "22023":
      return error.message;
    case "P0002":
      return "Caso no encontrado.";
    default:
      return "No hemos podido guardar el caso. Inténtalo de nuevo.";
  }
}

function field(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

function readTicket(formData: FormData) {
  return newTicketSchema.safeParse({
    category: field(formData, "category"),
    subject: field(formData, "subject"),
    message: field(formData, "message"),
    artifactId: field(formData, "artifactId"),
    versionId: field(formData, "versionId"),
    orderId: field(formData, "orderId"),
  });
}

/**
 * Caso nuevo con sesión (SUP-03), desde la ayuda, la biblioteca o un pedido.
 * Solo se enlaza un producto o pedido que sea de la persona (lo comprueba la
 * base de datos).
 */
export async function openTicket(
  _prev: TicketState | null,
  formData: FormData,
): Promise<TicketState> {
  const s = await session();
  if (!s) return { ok: false, error: "Inicia sesión de nuevo." };
  if (!(await limitByUser(RATE_LIMITS.support, s.userId)))
    return { ok: false, error: dbError({ code: "53400", message: "" }) };
  const parsed = readTicket(formData);
  if (!parsed.success)
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Datos no válidos.",
    };
  const d = parsed.data;
  const { data, error } = await s.supabase
    .rpc("open_ticket", {
      cat: d.category,
      subj: d.subject,
      msg: d.message,
      artifact: d.artifactId ?? null,
      version: d.versionId ?? null,
      ord: d.orderId ?? null,
    })
    .single();
  if (error) return { ok: false, error: dbError(error) };
  await notifyTicket(data.id, "opened", "0");
  redirect({
    href: `/account/tickets/${data.id}?nuevo=1`,
    locale: toLocale(field(formData, "locale")),
  });
  return { ok: true };
}

/**
 * Formulario de contacto de la ayuda sin cuenta (SUP-02): lo abre el servidor
 * con la clave secreta, con límite por IP. Devuelve el número del caso.
 */
export async function contactSupport(
  _prev: TicketState | null,
  formData: FormData,
): Promise<TicketState> {
  if (field(formData, "website")) return { ok: true, number: 0 }; // trampa para bots
  if (!(await limitByIp(RATE_LIMITS.support)))
    return { ok: false, error: dbError({ code: "53400", message: "" }) };
  const email = contactEmailSchema.safeParse(field(formData, "email").trim());
  if (!email.success)
    return { ok: false, error: email.error.issues[0]?.message };
  const parsed = readTicket(formData);
  if (!parsed.success)
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Datos no válidos.",
    };
  const db = createAdminClient();
  if (!db)
    return {
      ok: false,
      error: "El formulario no está disponible ahora mismo.",
    };
  const { data, error } = await db
    .rpc("open_contact_ticket", {
      email: email.data,
      cat: parsed.data.category,
      subj: parsed.data.subject,
      msg: parsed.data.message,
    })
    .single();
  if (error) return { ok: false, error: dbError(error) };
  await notifyTicket(data.id, "opened", "0");
  return { ok: true, number: Number(data.number) };
}

/** Respuesta en el hilo: quien pidió ayuda, el creador (si se le compartió) o soporte. */
export async function replyTicket(
  _prev: TicketState | null,
  formData: FormData,
): Promise<TicketState> {
  const s = await session();
  if (!s) return { ok: false, error: "Inicia sesión de nuevo." };
  if (!(await limitByUser(RATE_LIMITS.supportReply, s.userId)))
    return {
      ok: false,
      error: "Demasiados mensajes seguidos. Espera un poco.",
    };
  const parsed = replySchema.safeParse({
    ticketId: field(formData, "ticketId"),
    message: field(formData, "message"),
    internal: field(formData, "internal") === "on",
  });
  if (!parsed.success)
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Datos no válidos.",
    };
  const { ticketId, message, internal } = parsed.data;
  const { data: before } = await s.supabase
    .rpc("ticket_detail", { target: ticketId })
    .maybeSingle();
  const { error } = await s.supabase.rpc("reply_ticket", {
    target: ticketId,
    msg: message,
    internal_note: internal,
  });
  if (error) return { ok: false, error: dbError(error) };
  // Solo se avisa a quien pidió ayuda cuando le contesta otra persona.
  if (!internal && before && before.viewer !== "requester")
    await notifyTicket(ticketId, "reply", new Date().toISOString());
  refresh();
  return { ok: true, message: "Mensaje enviado." };
}

const manageSchema = z.object({
  ticketId: z.uuid(),
  status: z.enum(TICKET_STATUSES),
  priority: z.enum(TICKET_PRIORITIES),
  assignToMe: z.boolean(),
  share: z.boolean(),
});

/** Soporte: estado, prioridad, asignación y compartir con el creador (VEN-06). */
export async function manageTicket(
  _prev: TicketState | null,
  formData: FormData,
): Promise<TicketState> {
  const s = await session();
  if (!s) return { ok: false, error: "Inicia sesión de nuevo." };
  const parsed = manageSchema.safeParse({
    ticketId: field(formData, "ticketId"),
    status: field(formData, "status"),
    priority: field(formData, "priority"),
    assignToMe: field(formData, "assignToMe") === "on",
    share: field(formData, "share") === "on",
  });
  if (!parsed.success) return { ok: false, error: "Datos no válidos." };
  const d = parsed.data;
  const { data: before } = await s.supabase
    .rpc("ticket_detail", { target: d.ticketId })
    .maybeSingle();
  const { error } = await s.supabase.rpc("admin_update_ticket", {
    target: d.ticketId,
    new_status: d.status,
    new_priority: d.priority,
    assign_to_me: d.assignToMe,
    share: d.share,
  });
  if (error)
    return {
      ok: false,
      error:
        error.code === "42501"
          ? "Solo soporte gestiona casos."
          : dbError(error),
    };
  if (d.share && before && !before.shared_with_creator)
    await notifyTicket(d.ticketId, "shared", new Date().toISOString());
  refresh();
  return { ok: true, message: "Caso actualizado." };
}
