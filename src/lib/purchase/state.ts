import "server-only";
import { cache } from "react";
import { paymentsEnabled } from "@/lib/stripe/config";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/supabase/session";

/**
 * Qué puede hacer la persona que mira un artefacto:
 * - owner: es su artefacto · owned: ya lo tiene · free: conseguir gratis
 * - buy: comprar · soon: de pago, pero aún no se puede comprar
 */
export type BuyState = "owner" | "owned" | "free" | "buy" | "soon";

/** Lee cookies: úsalo dentro de <Suspense>. Se calcula una vez por petición. */
export const getBuyState = cache(
  async (
    artifactId: string,
    creatorUsername: string,
    priceCents: number,
  ): Promise<BuyState> => {
    const [user, supabase] = await Promise.all([
      getCurrentUser(),
      createClient(),
    ]);
    if (user?.username === creatorUsername) return "owner";
    if (user && supabase) {
      const { data: owned } = await supabase.rpc("has_entitlement", {
        target: artifactId,
      });
      if (owned) return "owned";
    }
    if (priceCents === 0) return "free";
    if (!paymentsEnabled() || !supabase) return "soon";
    const { data: purchasable } = await supabase.rpc("artifact_purchasable", {
      target: artifactId,
    });
    return purchasable ? "buy" : "soon";
  },
);
