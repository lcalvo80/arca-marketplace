"use server";

import { redirect } from "next/navigation";
import { after } from "next/server";
import { EVENTS } from "@/lib/observability/events";
import { trackServer } from "@/lib/observability/server-events";
import { createClient } from "@/lib/supabase/server";

export async function acceptCreatorAgreement(
  formData: FormData,
): Promise<void> {
  if (formData.get("agreement") !== "on") {
    redirect("/onboarding/creador?error=agreement");
  }
  const supabase = await createClient();
  if (!supabase) redirect("/login?error=config");

  const { error } = await supabase.rpc("accept_creator_agreement");
  if (error) redirect("/onboarding/creador?error=1");
  after(() => trackServer(EVENTS.creatorOnboarded));
  redirect("/dashboard");
}
