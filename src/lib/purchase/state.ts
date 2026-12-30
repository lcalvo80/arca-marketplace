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
    const paid = priceCents > 0;
    // La base de datos vuelve a comprobarlo todo al cotizar, al crear el pedido
    // y al conseguir lo gratuito: esto solo decide qué se muestra. Las tres
    // preguntas no dependen entre sí, así que van a la vez.
    const [owned, gate, purchasable] = await Promise.all([
      user && supabase
        ? supabase.rpc("has_entitlement", { target: artifactId })
        : null,
      supabase && (!paid || checkoutEnabled())
        ? supabase.rpc("my_purchase_gate", { paid })
        : null,
      supabase && paid && checkoutEnabled()
        ? supabase.rpc("artifact_purchasable", { target: artifactId })
        : null,
    ]);
    if (owned?.data) return "owned";
    if (paid && !checkoutEnabled()) return "soon";
    if (gate?.data === "paused" || gate?.data === "invite") return gate.data;
    if (!paid) return "free";
    return purchasable?.data ? "buy" : "soon";
  },
);
