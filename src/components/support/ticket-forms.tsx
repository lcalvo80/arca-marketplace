"use client";

import { useLocale, useTranslations } from "next-intl";
import { useActionState, useId } from "react";
import {
  contactSupport,
  manageTicket,
  openTicket,
  replyTicket,
  type TicketState,
} from "@/app/[locale]/account/tickets/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  MESSAGE_MAX,
  PRIORITY_LABEL,
  SUBJECT_MAX,
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
  type TicketCategory,
  type TicketPriority,
  type TicketStatus,
} from "@/lib/support/tickets";

const select =
  "border-input bg-background h-9 rounded-md border px-3 text-sm shadow-xs";

function Result({ state }: { state: TicketState | null }) {
  if (!state) return null;
  return state.ok ? (
    state.message ? (
      <p role="status" className="text-sm">
        {state.message}
      </p>
    ) : null
  ) : (
    <p role="alert" className="text-destructive text-sm">
      {state.error}
    </p>
  );
}

function TicketFields({ category }: { category?: TicketCategory }) {
  const t = useTranslations("support");
  const id = useId();
  return (
    <>
      <div className="space-y-1">
        <Label htmlFor={`${id}-cat`}>{t("category")}</Label>
        <select
          id={`${id}-cat`}
          name="category"
          defaultValue={category ?? "other"}
          className={select}
          required
        >
          {TICKET_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {t(`categories.${c}`)}
            </option>
          ))}
        </select>
      </div>
      <div className="space-y-1">
        <Label htmlFor={`${id}-subj`}>{t("subject")}</Label>
        <Input
          id={`${id}-subj`}
          name="subject"
          required
          minLength={3}
          maxLength={SUBJECT_MAX}
        />
      </div>
      <div className="space-y-1">
        <Label htmlFor={`${id}-msg`}>{t("message")}</Label>
        <Textarea
          id={`${id}-msg`}
          name="message"
          required
          minLength={10}
          maxLength={MESSAGE_MAX}
          rows={6}
          aria-describedby={`${id}-hint`}
        />
        <p id={`${id}-hint`} className="text-muted-foreground text-xs">
          {t("messageHint")}
        </p>
      </div>
    </>
  );
}

/** Caso nuevo con sesión; puede ir ligado a un artefacto, versión o pedido. */
export function NewTicketForm({
  category,
  artifactId,
  versionId,
  orderId,
}: {
  category?: TicketCategory;
  artifactId?: string;
  versionId?: string;
  orderId?: string;
}) {
  const t = useTranslations("support");
  const locale = useLocale();
  const [state, action, pending] = useActionState(openTicket, null);
  return (
    <form action={action} className="max-w-xl space-y-4">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="artifactId" value={artifactId ?? ""} />
      <input type="hidden" name="versionId" value={versionId ?? ""} />
      <input type="hidden" name="orderId" value={orderId ?? ""} />
      <TicketFields category={category} />
      <Button type="submit" disabled={pending}>
        {t("send")}
      </Button>
      <Result state={state} />
    </form>
  );
}

/** Contacto sin cuenta desde la ayuda (SUP-02): devuelve el número del caso. */
export function ContactForm() {
  const t = useTranslations("support");
  const id = useId();
  const [state, action, pending] = useActionState(contactSupport, null);
  if (state?.ok && state.number)
    return (
      <p role="status" className="font-medium">
        {t("contactDone", { number: state.number })}
      </p>
    );
  return (
    <form action={action} className="max-w-xl space-y-4">
      <div className="space-y-1">
        <Label htmlFor={`${id}-email`}>{t("email")}</Label>
        <Input
          id={`${id}-email`}
          name="email"
          type="email"
          autoComplete="email"
          required
        />
      </div>
      {/* Campo trampa: las personas no lo ven; los bots lo rellenan. */}
      <div aria-hidden className="hidden">
        <input name="website" tabIndex={-1} autoComplete="off" />
      </div>
      <TicketFields />
      <Button type="submit" disabled={pending}>
        {t("send")}
      </Button>
      <Result state={state} />
    </form>
  );
}

export function ReplyForm({
  ticketId,
  allowInternal,
}: {
  ticketId: string;
  allowInternal: boolean;
}) {
  const t = useTranslations("support");
  const id = useId();
  const [state, action, pending] = useActionState(replyTicket, null);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="ticketId" value={ticketId} />
      <div className="space-y-1">
        <Label htmlFor={`${id}-reply`}>{t("replyLabel")}</Label>
        <Textarea
          id={`${id}-reply`}
          name="message"
          required
          maxLength={MESSAGE_MAX}
          rows={4}
        />
      </div>
      {allowInternal ? (
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="internal" />
          {t("internal")}
        </label>
      ) : null}
      <Button type="submit" disabled={pending}>
        {t("reply")}
      </Button>
      <Result state={state} />
    </form>
  );
}

/** Controles de soporte en el detalle del caso (solo administración). */
export function ManageTicketForm({
  ticketId,
  status,
  priority,
  shared,
  canShare,
}: {
  ticketId: string;
  status: TicketStatus;
  priority: TicketPriority;
  shared: boolean;
  canShare: boolean;
}) {
  const t = useTranslations("support");
  const id = useId();
  const [state, action, pending] = useActionState(manageTicket, null);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="ticketId" value={ticketId} />
      <div className="flex flex-wrap gap-4">
        <div className="space-y-1">
          <Label htmlFor={`${id}-status`}>Estado</Label>
          <select
            id={`${id}-status`}
            name="status"
            defaultValue={status}
            className={select}
          >
            {TICKET_STATUSES.map((s) => (
              <option key={s} value={s}>
                {t(`statuses.${s}`)}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <Label htmlFor={`${id}-prio`}>Prioridad</Label>
          <select
            id={`${id}-prio`}
            name="priority"
            defaultValue={priority}
            className={select}
          >
            {TICKET_PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {PRIORITY_LABEL[p]}
              </option>
            ))}
          </select>
        </div>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="assignToMe" />
        Asignármelo
      </label>
      {canShare ? (
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="share" defaultChecked={shared} />
          Compartir con el creador (72 h para responder)
        </label>
      ) : null}
      <Button type="submit" variant="outline" disabled={pending}>
        Guardar
      </Button>
      <Result state={state} />
    </form>
  );
}
