import "server-only";
import { cache } from "react";
import { checkoutEnabled } from "@/lib/stripe/config";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/supabase/session";

/**
 * Qué puede hacer la persona que mira un artefacto:
 * - owner: es su artefacto · owned: ya lo tiene · free: conseguir gratis
 * - buy: comprar · soon: de pago, pero aún no se puede comprar
 * - paused: ventas detenidas desde el panel (GTM-05)
 * - invite: piloto cerrado y esta persona no está invitada (TST-05)
 */
export type BuyState =
  "owner" | "owned" | "free" | "buy" | "soon" | "paused" | "invite";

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
    if (priceCents > 0 && !checkoutEnabled()) return "soon";
    if (!supabase) return priceCents === 0 ? "free" : "soon";
    // La base de datos vuelve a comprobarlo al cotizar, al crear el pedido y al
    // conseguir lo gratuito: esto solo decide qué se muestra.
    const { data: gate } = await supabase.rpc("my_purchase_gate", {
      paid: priceCents > 0,
    });
    if (gate === "paused" || gate === "invite") return gate;
    if (priceCents === 0) return "free";
    const { data: purchasable } = await supabase.rpc("artifact_purchasable", {
      target: artifactId,
    });
    return purchasable ? "buy" : "soon";
  },
);
