"use server";

import { redirect } from "next/navigation";
import { after } from "next/server";
import { localePath } from "@/lib/i18n/redirect";
import { EVENTS } from "@/lib/observability/events";
import { trackServer } from "@/lib/observability/server-events";
import { createClient } from "@/lib/supabase/server";

export async function acceptCreatorAgreement(
  formData: FormData,
): Promise<void> {
  const to = await localePath();
  if (formData.get("agreement") !== "on") {
    redirect(to("/onboarding/creador?error=agreement"));
  }
  const supabase = await createClient();
  if (!supabase) redirect(to("/login?error=config"));

  const { error } = await supabase.rpc("accept_creator_agreement");
  if (error) redirect(to("/onboarding/creador?error=1"));
  after(() => trackServer(EVENTS.creatorOnboarded));
  redirect(to("/dashboard"));
}
