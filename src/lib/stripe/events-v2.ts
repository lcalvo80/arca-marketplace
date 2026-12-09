import { isAccountEvent } from "./accounts";

/** Lo mínimo de un aviso v2 («thin event») que hace falta para actuar. */
export type EventNotificationLike = {
  id: string;
  type: string;
  related_object?: { id?: string; type: string } | null;
};

export type V2Outcome =
  { status: "synced"; type: string } | { status: "ignored"; type: string };

/**
 * Avisos v2 de las cuentas de creadores (VEN-01). El aviso no trae el estado:
 * se vuelve a leer la cuenta y se copia a la base de datos. Repetir el mismo
 * aviso no cambia nada, así que no hace falta guardarlo.
 */
export async function handleV2Notification(
  notification: EventNotificationLike,
  syncAccount: (accountId: string) => Promise<void>,
): Promise<V2Outcome> {
  const related = notification.related_object;
  if (!isAccountEvent(notification.type) || !related?.id) {
    return { status: "ignored", type: notification.type };
  }
  if (!related.id.startsWith("acct_")) {
    return { status: "ignored", type: notification.type };
  }
  await syncAccount(related.id);
  return { status: "synced", type: notification.type };
}
