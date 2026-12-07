"use server";

import { updateTag } from "next/cache";
import { getTranslations } from "next-intl/server";
import { pickAttribution } from "@/lib/attribution";
import { limitByIp } from "@/lib/security/limit";
import { RATE_LIMITS } from "@/lib/security/rate-limit";
import { createPublicClient } from "@/lib/supabase/public";
import {
  WAITLIST_TAG,
  waitlistSchema,
  waitlistSource,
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
  return { status: "ok", message: t("ok") };
}
