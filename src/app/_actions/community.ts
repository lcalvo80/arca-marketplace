"use server";

import { refresh, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import type { z } from "@/lib/zod";
import { loginPath } from "@/lib/auth/access";
import { CATALOG_TAG } from "@/lib/catalog/queries";
import { REVIEW_MAX, replySchema, reviewSchema } from "@/lib/community/schemas";
import { isUuid } from "@/lib/creator/paths";
import { localePath } from "@/lib/i18n/redirect";
import { limitByUser } from "@/lib/security/limit";
import { RATE_LIMITS } from "@/lib/security/rate-limit";
import { createClient } from "@/lib/supabase/server";

/*
 * Comunidad: valoraciones, respuesta del creador, favoritos y avisos de
 * versión nueva. Todo actúa con la sesión del usuario: la base de datos (RLS)
 * decide quién puede valorar (solo compradores) y quién puede responder (solo
 * el creador).
 */

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

function readSlug(formData: FormData) {
  const slug = String(formData.get("slug") ?? "");
  return SLUG.test(slug) ? slug : null;
}

async function signedIn(next: string) {
  const to = await localePath();
  const supabase = await createClient();
  if (!supabase) redirect(to("/login?error=config"));
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) redirect(to(loginPath(next)));
  return { supabase, userId };
}

export type FormState = { error?: string; ok?: string } | null;

type Translator = Awaited<ReturnType<typeof getTranslations<"reviewForm">>>;

/** Mensaje de validación en el idioma de quien escribe (los esquemas no dependen del idioma). */
function issueMessage(
  t: Translator,
  error: z.ZodError | undefined,
  fallback: "checkReview" | "checkReply",
): string {
  const field = error?.issues[0]?.path[0];
  if (field === "rating") return t("ratingInvalid");
  if (field === "body" || field === "reply")
    return t("tooLong", { max: REVIEW_MAX });
  return t(fallback);
}

/** Crear o editar la valoración propia (solo si se tiene el artefacto). */
export async function saveReview(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const t = await getTranslations("reviewForm");
  const slug = readSlug(formData);
  const parsed = reviewSchema.safeParse({
    artifactId: formData.get("artifactId"),
    rating: formData.get("rating"),
    body: formData.get("body") ?? "",
  });
  if (!slug || !parsed.success)
    return { error: issueMessage(t, parsed.error, "checkReview") };
  const { supabase, userId } = await signedIn(`/a/${slug}`);
  if (!(await limitByUser(RATE_LIMITS.review, userId))) {
    const common = await getTranslations("common");
    return { error: common("tooMany") };
  }
  const { artifactId, rating, body } = parsed.data;
  const { data: existing } = await supabase
    .from("reviews")
    .select("id")
    .eq("artifact_id", artifactId)
    .eq("buyer_id", userId)
    .maybeSingle();
  const { error } = existing
    ? await supabase
        .from("reviews")
        .update({ rating, body })
        .eq("id", existing.id)
    : await supabase
        .from("reviews")
        .insert({ artifact_id: artifactId, buyer_id: userId, rating, body });
  if (error)
    return {
      error: error.code === "42501" ? t("onlyBuyers") : t("saveFailed"),
    };
  updateTag(CATALOG_TAG);
  return { ok: existing ? t("updated") : t("thanks") };
}

/** Borrar la valoración propia. */
export async function deleteReview(formData: FormData): Promise<void> {
  const slug = readSlug(formData);
  const reviewId = String(formData.get("reviewId") ?? "");
  if (!slug || !isUuid(reviewId)) return;
  const { supabase, userId } = await signedIn(`/a/${slug}`);
  await supabase
    .from("reviews")
    .delete()
    .eq("id", reviewId)
    .eq("buyer_id", userId);
  updateTag(CATALOG_TAG);
}

/** Respuesta pública del creador a una valoración (vacía = quitarla). */
export async function replyToReview(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const t = await getTranslations("reviewForm");
  const slug = readSlug(formData);
  const parsed = replySchema.safeParse({
    reviewId: formData.get("reviewId"),
    reply: formData.get("reply") ?? "",
  });
  if (!slug || !parsed.success)
    return { error: issueMessage(t, parsed.error, "checkReply") };
  const { supabase } = await signedIn(`/a/${slug}`);
  const { error } = await supabase.rpc("reply_to_review", {
    target: parsed.data.reviewId,
    reply: parsed.data.reply,
  });
  if (error) return { error: t("replyFailed") };
  updateTag(CATALOG_TAG);
  return {
    ok: parsed.data.reply ? t("replyPublished") : t("replyRemoved"),
  };
}

async function toggle(
  table: "favorites" | "version_alerts",
  formData: FormData,
): Promise<void> {
  const slug = readSlug(formData);
  const artifactId = String(formData.get("artifactId") ?? "");
  if (!slug || !isUuid(artifactId)) return;
  const { supabase, userId } = await signedIn(`/a/${slug}`);
  if (formData.get("on") === "1") {
    await supabase
      .from(table)
      .upsert(
        { user_id: userId, artifact_id: artifactId },
        { ignoreDuplicates: true },
      );
  } else {
    await supabase
      .from(table)
      .delete()
      .eq("user_id", userId)
      .eq("artifact_id", artifactId);
  }
  refresh();
}

/** Añadir o quitar de favoritos. */
export async function toggleFavorite(formData: FormData): Promise<void> {
  await toggle("favorites", formData);
}

/** Pedir o quitar el aviso de versiones nuevas. */
export async function toggleVersionAlert(formData: FormData): Promise<void> {
  await toggle("version_alerts", formData);
}
