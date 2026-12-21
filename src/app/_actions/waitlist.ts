"use server";

import { updateTag } from "next/cache";
import { getTranslations } from "next-intl/server";
import { pickAttribution } from "@/lib/attribution";
import { limitByIp } from "@/lib/security/limit";
import { RATE_LIMITS } from "@/lib/security/rate-limit";
import { createPublicClient } from "@/lib/supabase/public";
import {
  WAITLIST_TAG,
  surveySchema,
  waitlistSchema,
  waitlistSource,
  type SurveyState,
  type WaitlistState,
} from "@/lib/waitlist";

/** Alta en la lista de espera. Si el email ya estaba, respondemos igual (no revelamos quién está). */
export async function joinWaitlist(
  _prev: WaitlistState,
  formData: FormData,
): Promise<WaitlistState> {
  const t = await getTranslations("waitlist.form");
  const parsed = waitlistSchema.safeParse({
    email: formData.get("email"),
    role: formData.get("role"),
  });
  if (!parsed.success) {
    return { status: "error", message: t("invalidEmail") };
  }
  if (!(await limitByIp(RATE_LIMITS.waitlist))) {
    const common = await getTranslations("common");
    return { status: "error", message: common("tooMany") };
  }
  const supabase = createPublicClient();
  if (!supabase) {
    return { status: "error", message: t("unavailable") };
  }
  const { error } = await supabase.from("waitlist").insert({
    email: parsed.data.email,
    role_interest: parsed.data.role,
    source: waitlistSource(formData.get("source")),
    utm: pickAttribution(formData),
  });
  if (error && error.code !== "23505") {
    return { status: "error", message: t("saveFailed") };
  }
  if (!error) updateTag(WAITLIST_TAG);
  return { status: "ok", message: t("ok"), role: parsed.data.role };
}

/**
 * Encuesta corta y voluntaria tras apuntarse (C27 · T28). Anónima: no guarda el
 * correo, así que las respuestas no se pueden unir a la lista de espera.
 */
export async function answerWaitlistSurvey(
  _prev: SurveyState,
  formData: FormData,
): Promise<SurveyState> {
  const t = await getTranslations("waitlist.survey");
  const parsed = surveySchema.safeParse({
    role: formData.get("role"),
    categories: formData.getAll("categories"),
    price: formData.get("price"),
    comment: formData.get("comment") ?? "",
  });
  if (!parsed.success) {
    return { status: "error", message: t("missingPrice") };
  }
  if (!(await limitByIp(RATE_LIMITS.waitlistSurvey))) {
    const common = await getTranslations("common");
    return { status: "error", message: common("tooMany") };
  }
  const supabase = createPublicClient();
  if (!supabase) {
    return { status: "error", message: t("saveFailed") };
  }
  const { error } = await supabase.from("waitlist_survey").insert({
    role_interest: parsed.data.role,
    categories: parsed.data.categories,
    price_band: parsed.data.price,
    comment: parsed.data.comment,
    source: waitlistSource(formData.get("source")),
  });
  if (error) {
    return { status: "error", message: t("saveFailed") };
  }
  return { status: "ok", message: t("thanks") };
}
