import "server-only";
import { cache } from "react";
import { checkoutEnabled } from "@/lib/stripe/config";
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
    const sellable = priceCents > 0 && checkoutEnabled();
    const [owned, purchasable] = await Promise.all([
      user && supabase
        ? supabase.rpc("has_entitlement", { target: artifactId })
        : null,
      sellable && supabase
        ? supabase.rpc("artifact_purchasable", { target: artifactId })
        : null,
    ]);
    if (owned?.data) return "owned";
    if (priceCents === 0) return "free";
    return purchasable?.data ? "buy" : "soon";
  },
);
