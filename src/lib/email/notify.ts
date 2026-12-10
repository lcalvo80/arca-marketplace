import "server-only";
import { siteConfig } from "@/config/site";
import { createAdminClient, type AdminClient } from "@/lib/supabase/admin";
import type { Database } from "@/lib/supabase/database.types";
import { isLocale, type Locale } from "@/lib/i18n/locale";
import { readEmailConfig, type EmailConfig } from "./config";
import type { Email, RoleChange } from "./messages";
import {
  appealEmail,
  newVersionEmail,
  reportEmail,
  securityAlertEmail,
  suspendedBuyerEmail,
  reviewResultEmail,
  saleEmail,
  ticketEmail,
  weeklySummaryEmail,
  welcomeEmail,
} from "./messages";
import { parseNetByCurrency } from "./summary";
import { sendEmail, sendEmailBatch } from "./send";

/*
 * Correos automáticos. Necesitan Resend (RESEND_API_KEY, EMAIL_FROM) y la clave
 * secreta de Supabase para leer los correos de los destinatarios. Sin ellas no
 * se envía nada y la app funciona igual. Un fallo de correo nunca rompe la
 * acción que lo provoca: se registra en el log y sigue.
 */

type Ctx = { config: EmailConfig; db: AdminClient };

function context(): Ctx | null {
  const config = readEmailConfig();
  const db = config ? createAdminClient() : null;
  return config && db ? { config, db } : null;
}

async function safely(what: string, run: (ctx: Ctx) => Promise<void>) {
  const ctx = context();
  if (!ctx) return;
  try {
    await run(ctx);
  } catch (error) {
    console.error(
      `Correo: ${what}`,
      error instanceof Error ? error.message : error,
    );
  }
}

async function emailOf(
  db: AdminClient,
  userId: string,
): Promise<string | null> {
  const { data, error } = await db.auth.admin.getUserById(userId);
  if (error) throw new Error(`Leer usuario: ${error.message}`);
  return data.user?.email ?? null;
}

/**
 * Idioma de cada destinatario (C9), por correo. Quien no tiene cuenta recibe
 * el español, el idioma por defecto.
 */
export async function localesOf(
  db: AdminClient,
  emails: readonly string[],
): Promise<(email: string) => Locale> {
  const map = new Map<string, Locale>();
  if (emails.length > 0) {
    const { data, error } = await db.rpc("email_locales", {
      emails: [...emails],
    });
    if (error) throw new Error(`Idiomas: ${error.message}`);
    for (const row of data)
      if (isLocale(row.locale)) map.set(row.email, row.locale);
  }
  return (email) => map.get(email.toLowerCase()) ?? "es";
}

async function localeOf(db: AdminClient, email: string): Promise<Locale> {
  return (await localesOf(db, [email]))(email);
}

/** Envía el mismo correo, uno por idioma, a una lista de destinatarios. */
async function sendByLocale(
  ctx: Ctx,
  emails: readonly string[],
  build: (locale: Locale) => Promise<Email>,
  idempotencyKey: string,
) {
  const unique = [...new Set(emails)];
  const localeFor = await localesOf(ctx.db, unique);
  const groups = new Map<Locale, string[]>();
  for (const e of unique) {
    const l = localeFor(e);
    groups.set(l, [...(groups.get(l) ?? []), e]);
  }
  for (const [locale, list] of groups)
    await sendEmailBatch(ctx.config, list, await build(locale), {
      idempotencyKey: `${idempotencyKey}-${locale}`,
    });
}

/** Bienvenida, una sola vez por persona (la base de datos lo garantiza). */
export function notifyWelcome(userId: string): Promise<void> {
  return safely("bienvenida", async ({ config, db }) => {
    const { data: first, error } = await db.rpc("claim_welcome_email", {
      target: userId,
    });
    if (error) throw new Error(error.message);
    if (!first) return;
    const [email, profile] = await Promise.all([
      emailOf(db, userId),
      db
        .from("profiles")
        .select("username, display_name")
        .eq("id", userId)
        .single(),
    ]);
    if (!email) return;
    const name = profile.data?.display_name ?? profile.data?.username ?? "";
    await sendEmail(
      config,
      email,
      await welcomeEmail({
        name,
        siteUrl: siteConfig.url,
        locale: await localeOf(db, email),
      }),
      { idempotencyKey: `bienvenida-${userId}` },
    );
  });
}

/** Aviso al creador de una venta pagada. */
export function notifySale(orderId: string): Promise<void> {
  return safely("venta", async ({ config, db }) => {
    const { data, error } = await db
      .from("orders")
      .select(
        "amount_cents, tax_cents, platform_fee_cents, currency, artifact:artifacts (title, creator_id)",
      )
      .eq("id", orderId)
      .single();
    if (error) throw new Error(error.message);
    if (!data.artifact) return;
    const email = await emailOf(db, data.artifact.creator_id);
    if (!email) return;
    await sendEmail(
      config,
      email,
      await saleEmail({
        title: data.artifact.title,
        netCents: data.amount_cents - data.tax_cents - data.platform_fee_cents,
        currency: data.currency,
        siteUrl: siteConfig.url,
        locale: await localeOf(db, email),
      }),
      { idempotencyKey: `venta-${orderId}` },
    );
  });
}

type ArtifactRow = Database["public"]["Tables"]["artifacts"]["Row"];
type VersionRow = Database["public"]["Tables"]["artifact_versions"]["Row"];

/** Resultado de la revisión de un artefacto nuevo, al creador. */
export function notifyArtifactReviewed(artifact: ArtifactRow): Promise<void> {
  return safely("revisión de artefacto", async ({ config, db }) => {
    const approved = artifact.status === "approved";
    const email = await emailOf(db, artifact.creator_id);
    if (!email) return;
    await sendEmail(
      config,
      email,
      await reviewResultEmail({
        title: artifact.title,
        slug: artifact.slug,
        artifactId: artifact.id,
        approved,
        reason: artifact.rejection_reason,
        siteUrl: siteConfig.url,
        locale: await localeOf(db, email),
      }),
      { idempotencyKey: `revision-${artifact.id}-${artifact.updated_at}` },
    );
  });
}

/**
 * Resultado de la revisión de una versión nueva, al creador; si se aprueba,
 * aviso a quienes lo pidieron.
 */
export function notifyVersionReviewed(version: VersionRow): Promise<void> {
  return safely("revisión de versión", async ({ config, db }) => {
    const { data: artifact, error } = await db
      .from("artifacts")
      .select("id, slug, title, creator_id, status")
      .eq("id", version.artifact_id)
      .single();
    if (error) throw new Error(error.message);
    const approved = version.review_status === "approved";
    const creatorEmail = await emailOf(db, artifact.creator_id);
    if (creatorEmail)
      await sendEmail(
        config,
        creatorEmail,
        await reviewResultEmail({
          title: artifact.title,
          slug: artifact.slug,
          artifactId: artifact.id,
          version: version.version,
          approved,
          reason: version.rejection_reason,
          siteUrl: siteConfig.url,
          locale: await localeOf(db, creatorEmail),
        }),
        { idempotencyKey: `revision-version-${version.id}` },
      );
    if (!approved || artifact.status !== "approved") return;
    const { data: rows, error: rError } = await db.rpc(
      "version_alert_recipients",
      { target: artifact.id },
    );
    if (rError) throw new Error(rError.message);
    const recipients = rows.map((r) => r.email);
    if (recipients.length === 0) return;
    await sendByLocale(
      { config, db },
      recipients,
      (locale) =>
        newVersionEmail({
          title: artifact.title,
          slug: artifact.slug,
          version: version.version,
          changelog: version.changelog_md,
          siteUrl: siteConfig.url,
          locale,
        }),
      `version-${version.id}`,
    );
  });
}

/** Resumen semanal a cada creador con actividad. Devuelve cuántos se enviaron. */
export async function sendWeeklySummaries(now = new Date()): Promise<number> {
  const ctx = context();
  if (!ctx) return 0;
  const since = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const { data, error } = await ctx.db.rpc("weekly_creator_summaries", {
    since: since.toISOString(),
  });
  if (error) throw new Error(`Resumen semanal: ${error.message}`);
  const week = now.toISOString().slice(0, 10);
  const localeFor = await localesOf(
    ctx.db,
    data.map((r) => r.email),
  );
  let sent = 0;
  for (const row of data) {
    try {
      await sendEmail(
        ctx.config,
        row.email,
        await weeklySummaryEmail({
          name: row.name,
          sales: Number(row.sales),
          net: parseNetByCurrency(row.net_by_currency),
          reviews: Number(row.reviews),
          siteUrl: siteConfig.url,
          locale: localeFor(row.email),
        }),
        { idempotencyKey: `resumen-${row.creator_id}-${week}` },
      );
      sent++;
    } catch (e) {
      console.error(
        "Correo: resumen semanal",
        row.creator_id,
        e instanceof Error ? e.message : e,
      );
    }
  }
  return sent;
}

/**
 * Aviso de un caso de soporte (SUP-03): solo el número y el enlace. A quien
 * escribió sin cuenta no se le manda enlace (no podría abrirlo). «shared» va
 * al creador cuando soporte le comparte el caso.
 */
export function notifyTicket(
  ticketId: string,
  kind: "opened" | "reply" | "shared",
  stamp: string,
): Promise<void> {
  return safely("caso de soporte", async ({ config, db }) => {
    const { data, error } = await db
      .rpc("ticket_notify_target", { target: ticketId })
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) return;
    const email = kind === "shared" ? data.creator_email : data.email;
    if (!email) return;
    await sendEmail(
      config,
      email,
      await ticketEmail({
        number: Number(data.number),
        kind,
        ticketId: kind === "shared" || data.has_account ? ticketId : null,
        siteUrl: siteConfig.url,
        locale: await localeOf(db, email),
      }),
      { idempotencyKey: `caso-${ticketId}-${kind}-${stamp}` },
    );
  });
}

/**
 * Denuncias (MOD-05). «received»: acuse a quien denunció. «decided»: decisión
 * a quien denunció y, si se actuó sobre el producto, aviso al creador (sin
 * decirle quién denunció).
 */
export function notifyReport(
  reportId: string,
  kind: "received" | "decided",
): Promise<void> {
  return safely("denuncia", async ({ config, db }) => {
    const { data, error } = await db
      .rpc("report_notify_target", { target: reportId })
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) return;
    const outcome =
      data.status === "resolved" || data.status === "dismissed"
        ? data.status
        : null;
    const common = {
      reportId,
      number: Number(data.number),
      artifactTitle: data.artifact_title,
      reason: data.reason,
      decision: data.decision,
      outcome,
      suspended: data.suspended,
      siteUrl: siteConfig.url,
    };
    if (kind === "received" || outcome) {
      if (data.reporter_email)
        await sendEmail(
          config,
          data.reporter_email,
          await reportEmail({
            ...common,
            kind,
            locale: await localeOf(db, data.reporter_email),
          }),
          { idempotencyKey: `denuncia-${reportId}-${kind}` },
        );
    }
    if (kind === "decided" && outcome === "resolved" && data.creator_email)
      await sendEmail(
        config,
        data.creator_email,
        await reportEmail({
          ...common,
          kind: "creator",
          locale: await localeOf(db, data.creator_email),
        }),
        { idempotencyKey: `denuncia-${reportId}-creador` },
      );
  });
}

/** Devuelve a soporte los casos que el creador no respondió a tiempo (VEN-06). */
export async function escalateOverdueTickets(): Promise<number> {
  const db = createAdminClient();
  if (!db) return 0;
  const { data, error } = await db.rpc("escalate_overdue_tickets");
  if (error) throw new Error(`Escalado de casos: ${error.message}`);
  return data;
}

/**
 * Avisa a quienes tienen en su biblioteca un producto suspendido por una
 * denuncia (MOD-05). Sin revelar quién denunció. Un aviso por denuncia.
 */
export function notifyAffectedBuyers(reportId: string): Promise<void> {
  return safely("compradores afectados", async ({ config, db }) => {
    const { data, error } = await db.rpc("report_affected_buyers", {
      target: reportId,
    });
    if (error) throw new Error(error.message);
    const first = data[0];
    if (!first) return;
    await sendByLocale(
      { config, db },
      data.map((b) => b.email),
      (locale) =>
        suspendedBuyerEmail({
          artifactTitle: first.artifact_title,
          reason: first.reason,
          siteUrl: siteConfig.url,
          locale,
        }),
      `suspension-${reportId}`,
    );
  });
}

/** Recurso (MOD-05): acuse al presentarlo y decisión a quien recurrió. */
export function notifyAppeal(
  appealId: string,
  kind: "received" | "decided",
): Promise<void> {
  return safely("recurso", async ({ config, db }) => {
    const { data, error } = await db
      .rpc("appeal_notify_target", { target: appealId })
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!data?.email) return;
    await sendEmail(
      config,
      data.email,
      await appealEmail({
        reportId: data.report_id,
        number: Number(data.number),
        kind,
        artifactTitle: data.artifact_title ?? "",
        overturned: data.status === "overturned",
        decision: data.decision,
        siteUrl: siteConfig.url,
        locale: await localeOf(db, data.email),
      }),
      { idempotencyKey: `recurso-${appealId}-${kind}` },
    );
  });
}

/**
 * Cambio de permisos del equipo (IAM-04): avisa a la persona afectada y a
 * todos los administradores (también a quien lo hizo, como acuse). Los
 * nombres son @usuario; nunca correos de terceros.
 */
export function notifyRoleChange(
  change:
    | {
        kind: "granted" | "revoked";
        role: string;
        actorId: string;
        targetId: string;
        expiresAt: string | null;
      }
    | { kind: "mfa"; required: boolean; actorId: string },
): Promise<void> {
  return safely("cambio de permisos", async (ctx) => {
    const { db } = ctx;
    const ids = [
      change.actorId,
      ...("targetId" in change ? [change.targetId] : []),
    ];
    const [{ data: people, error }, { data: admins, error: adminsError }] =
      await Promise.all([
        db.from("profiles").select("id, username").in("id", ids),
        db
          .from("profiles")
          .select("id")
          .eq("role", "admin")
          .is("closed_at", null),
      ]);
    if (error) throw new Error(error.message);
    if (adminsError) throw new Error(adminsError.message);
    const name = (id: string) =>
      people?.find((p) => p.id === id)?.username ?? "?";
    const full: RoleChange =
      change.kind === "mfa"
        ? {
            kind: "mfa",
            required: change.required,
            actor: name(change.actorId),
          }
        : {
            kind: change.kind,
            role: change.role,
            actor: name(change.actorId),
            target: name(change.targetId),
            expiresAt: change.expiresAt,
          };
    const key = `permisos-${change.kind}-${"targetId" in change ? `${change.targetId}-${change.role}` : String(change.required)}-${Date.now()}`;

    if ("targetId" in change) {
      const email = await emailOf(db, change.targetId);
      if (email)
        await sendEmail(
          ctx.config,
          email,
          await securityAlertEmail({
            change: full,
            to: "target",
            siteUrl: siteConfig.url,
            locale: await localeOf(db, email),
          }),
          { idempotencyKey: `${key}-afectado` },
        );
    }
    const adminEmails = (
      await Promise.all((admins ?? []).map((a) => emailOf(db, a.id)))
    ).filter((e): e is string => Boolean(e));
    if (adminEmails.length > 0)
      await sendByLocale(
        ctx,
        adminEmails,
        (locale) =>
          securityAlertEmail({
            change: full,
            to: "admin",
            siteUrl: siteConfig.url,
            locale,
          }),
        `${key}-admin`,
      );
  });
}
