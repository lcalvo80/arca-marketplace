/**
 * Eventos de producto (Anexo B.6 de la especificación). Una sola lista para el
 * navegador y el servidor, para que los nombres no se desvíen.
 */
export const EVENTS = {
  /** Navegador, con consentimiento: alguien comparte un artefacto o perfil. */
  shareClicked: "share_clicked",
  /** Navegador, con consentimiento: alguien se apunta a la lista de espera. */
  waitlistJoined: "waitlist_joined",
  /** Servidor, anónimo: alguien acepta el acuerdo y se hace creador. */
  creatorOnboarded: "creator_onboarded",
  /** Servidor, anónimo: el admin aprueba un artefacto. */
  artifactPublished: "artifact_published",
  /** Servidor, anónimo: se abre Stripe Checkout. */
  checkoutStarted: "checkout_started",
  /** Servidor, anónimo: Stripe confirma un pago. */
  purchaseCompleted: "purchase_completed",
} as const;

export type EventName = (typeof EVENTS)[keyof typeof EVENTS];

/** Propiedades permitidas: datos del producto, nunca de personas. */
export type EventProps = Record<string, string | number | boolean | null>;
