import type { Locale } from "@/lib/i18n/locale";
import type messages from "../../messages/es.json";

// Claves de traducción comprobadas por TypeScript: el español es la referencia.
declare module "next-intl" {
  interface AppConfig {
    Locale: Locale;
    Messages: typeof messages;
  }
}
