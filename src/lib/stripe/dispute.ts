import "server-only";
import type Stripe from "stripe";
import {
  buildDisputeEvidence,
  parseDisputeFacts,
  type DisputeFacts,
} from "./dispute-evidence";

/**
 * Guarda las pruebas de una disputa en Stripe (SUP-05). Con `submit: false`
 * quedan como borrador que solo ve el equipo; con `submit: true` se envían al
 * banco y ya no se pueden cambiar.
 */
export async function saveDisputeEvidence(
  stripe: Stripe,
  rawFacts: unknown,
  siteUrl: string,
  submit: boolean,
): Promise<DisputeFacts> {
  const facts = parseDisputeFacts(rawFacts);
  if (!facts) throw new Error("Faltan los datos del pedido de la disputa");
  await stripe.disputes.update(facts.dispute_id, {
    evidence: buildDisputeEvidence(facts, siteUrl),
    submit,
  });
  return facts;
}
