import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createPublicClient } from "@/lib/supabase/public";
import { WAITLIST_TAG } from "@/lib/waitlist";

/** Personas en la lista de espera. En caché unos minutos; se renueva al apuntarse alguien. */
export async function getWaitlistCount(): Promise<number | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag(WAITLIST_TAG);
  const supabase = createPublicClient();
  if (!supabase) return null;
  const { data, error } = await supabase.rpc("waitlist_count");
  if (error) return null;
  return Number(data);
}

/** Cuántas personas llegaron con mi enlace de invitación. */
export async function getMyReferrals(): Promise<{
  signups: number;
  waitlist: number;
}> {
  const supabase = await createClient();
  if (!supabase) return { signups: 0, waitlist: 0 };
  const { data } = await supabase.rpc("my_referrals").maybeSingle();
  return {
    signups: Number(data?.signups ?? 0),
    waitlist: Number(data?.waitlist ?? 0),
  };
}

export type PublicFees = {
  default: number;
  founding: number;
  foundingDays: number;
  foundingLimit: number;
};

/** Comisiones vigentes (puntos básicos), para mostrarlas a futuros creadores. */
export async function getPublicFees(): Promise<PublicFees | null> {
  "use cache";
  cacheLife("hours");
  const supabase = createPublicClient();
  if (!supabase) return null;
  const { data } = await supabase
    .from("platform_settings")
    .select(
      "default_fee_bps, founding_fee_bps, founding_period_days, founding_creator_limit",
    )
    .maybeSingle();
  if (!data) return null;
  return {
    default: data.default_fee_bps,
    founding: data.founding_fee_bps,
    foundingDays: data.founding_period_days,
    foundingLimit: data.founding_creator_limit,
  };
}
