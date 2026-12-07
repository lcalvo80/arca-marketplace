"use server";

import { createPublicClient } from "@/lib/supabase/public";
import { waitlistSchema, type WaitlistState } from "@/lib/waitlist";

const OK: WaitlistState = {
  status: "ok",
  message: "¡Apuntado! Te avisaremos por email cuando abramos.",
};

/** Alta en la lista de espera. Si el email ya estaba, respondemos igual (no revelamos quién está). */
export async function joinWaitlist(
  _prev: WaitlistState,
  formData: FormData,
): Promise<WaitlistState> {
  const parsed = waitlistSchema.safeParse({
    email: formData.get("email"),
    role: formData.get("role"),
  });
  if (!parsed.success) {
    return { status: "error", message: "Escribe un email válido." };
  }
  const supabase = createPublicClient();
  if (!supabase) {
    return {
      status: "error",
      message: "La lista de espera aún no está disponible.",
    };
  }
  const { error } = await supabase.from("waitlist").insert({
    email: parsed.data.email,
    role_interest: parsed.data.role,
    source: "home",
  });
  if (error && error.code !== "23505") {
    return {
      status: "error",
      message: "No se pudo guardar. Inténtalo de nuevo.",
    };
  }
  return OK;
}
