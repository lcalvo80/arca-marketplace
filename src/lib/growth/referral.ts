import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

/** Apunta quién invitó a una cuenta nueva. Sin clave secreta no hace nada. */
export async function recordReferral(
  userId: string,
  ref: string,
): Promise<void> {
  const db = createAdminClient();
  if (!db) return;
  const { error } = await db.rpc("set_referrer", {
    target: userId,
    ref_username: ref,
  });
  if (error) console.error("Referido", error.message);
}
