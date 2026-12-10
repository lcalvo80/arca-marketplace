"use server";

import { redirect } from "@/i18n/navigation";
import { notifyTicket } from "@/lib/email/notify";
import { toLocale } from "@/lib/i18n/locale";
import { refundRequestSchema } from "@/lib/purchase/refunds";
import { limitByUser } from "@/lib/security/limit";
import { RATE_LIMITS } from "@/lib/security/rate-limit";
import { createClient } from "@/lib/supabase/server";

export type RefundRequestState = { error: string } | null;

function field(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

/**
 * Pedir una devolución de un pedido propio (SUP-04). La base de datos
 * comprueba que el pedido es de la persona y admite devolución, guarda si
 * consintió el acceso inmediato y abre un caso de soporte como acuse.
 */
export async function requestRefund(
  _prev: RefundRequestState,
  formData: FormData,
): Promise<RefundRequestState> {
  const supabase = await createClient();
  if (!supabase) return { error: "Inicia sesión de nuevo." };
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (!userId) return { error: "Inicia sesión de nuevo." };
  if (!(await limitByUser(RATE_LIMITS.support, userId)))
    return {
      error: "Has enviado muchas solicitudes seguidas. Espera un poco.",
    };

  const parsed = refundRequestSchema.safeParse({
    orderId: field(formData, "orderId"),
    reason: field(formData, "reason"),
    details: field(formData, "details"),
  });
  if (!parsed.success)
    return { error: parsed.error.issues[0]?.message ?? "Datos no válidos." };
  const d = parsed.data;

  const { data, error } = await supabase
    .rpc("request_refund", {
      target: d.orderId,
      why: d.reason,
      details: d.details,
    })
    .single();
  if (error) {
    if (error.code === "22023" || error.code === "23505")
      return { error: error.message };
    if (error.code === "P0002") return { error: "Pedido no encontrado." };
    return {
      error: "No hemos podido enviar la solicitud. Inténtalo de nuevo.",
    };
  }
  await notifyTicket(data.ticket_id, "opened", "0");
  redirect({
    href: `/pedidos/${d.orderId}?devolucion=1`,
    locale: toLocale(field(formData, "locale")),
  });
  return null;
}
