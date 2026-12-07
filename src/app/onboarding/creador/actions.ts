"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function becomeCreator(): Promise<void> {
  const supabase = await createClient();
  if (!supabase) redirect("/login?error=config");

  const { error } = await supabase.rpc("become_creator");
  if (error) redirect("/onboarding/creador?error=1");
  redirect("/dashboard");
}
