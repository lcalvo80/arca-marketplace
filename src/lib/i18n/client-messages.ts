import type { Messages } from "next-intl";

/**
 * Grupos de textos que usan los componentes que se ejecutan en el navegador.
 * Solo estos viajan con cada página; el resto se queda en el servidor.
 * `client-messages.test.ts` falla si aquí falta o sobra alguno.
 */
export const CLIENT_NAMESPACES = [
  "account",
  "appeal",
  "checkout",
  "command",
  "common",
  "cookies",
  "creatorErrors",
  "dashboard",
  "dashboardDetails",
  "dashboardForm",
  "dashboardLinks",
  "dashboardPricing",
  "dashboardUpload",
  "dashboardVersion",
  "error",
  "explore",
  "guide",
  "language",
  "licenses",
  "login",
  "mobileNav",
  "notice",
  "orderWatch",
  "refunds",
  "report",
  "reviewForm",
  "security",
  "sorts",
  "support",
  "theme",
  "userMenu",
  "waitlist",
] as const satisfies readonly (keyof Messages)[];

export function clientMessages(messages: Messages): Partial<Messages> {
  return Object.fromEntries(
    CLIENT_NAMESPACES.map((key) => [key, messages[key]]),
  ) as Partial<Messages>;
}
