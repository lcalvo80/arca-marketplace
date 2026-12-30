import { getLocale, getTranslations } from "next-intl/server";

/*
 * Mensajes de las acciones de compradores (biblioteca, cuenta, soporte,
 * pedidos, denuncias y recursos) en el idioma de quien las usa (C9). Los
 * esquemas devuelven códigos y la base de datos, frases en español: aquí se
 * convierten en el texto de «actionErrors».
 */

/** Frases de la base de datos que explican algo que la persona puede arreglar. */
const DB_CODES = {
  "Este pedido no admite una devolución": "refundNotAllowed",
  "Ya tienes una solicitud en curso para este pedido": "refundPending",
  "No puedes denunciar tu propio producto": "ownProduct",
  "Ya has recurrido esta decisión": "alreadyAppealed",
  "Esta decisión no se puede recurrir (o ha pasado el plazo de seis meses)":
    "appealNotAllowed",
  "Una cuenta de administración no se cierra desde aquí": "adminAccount",
  "Tienes un pago en curso. Espera a que termine e inténtalo de nuevo.":
    "paymentInProgress",
  "Escribe un correo válido": "email",
  "Escribe un mensaje": "messageRequired",
  "Escribe un asunto y explica qué pasa (al menos 10 caracteres)":
    "explainMin:10",
  "Explica qué pasa (al menos 10 caracteres)": "explainMin:10",
  "Explica por qué no estás de acuerdo (al menos 10 caracteres)": "disagreeMin",
  "Para derechos de autor o marca, añade un enlace a la obra original o explica la infracción con más detalle":
    "ipEvidence",
} as const satisfies Record<string, string>;

export async function actionTexts() {
  const [t, locale] = await Promise.all([
    getTranslations("actionErrors"),
    getLocale(),
  ]);
  /** Código de un esquema («maxChars:80» lleva el límite tras los dos puntos). */
  const code = (value: string | undefined): string => {
    const [key = "", max = ""] = (value ?? "").split(":");
    return key !== "" && t.has(key as "invalid")
      ? t(key as "invalid", { max } as never)
      : t("invalid");
  };
  return {
    t,
    /** Primer error de un formulario. */
    issue: (error: { issues: readonly { message: string }[] } | undefined) =>
      code(error?.issues[0]?.message),
    /** Aviso de la base de datos: traducido o, si no se conoce, el genérico. */
    db: (message: string, fallback: string): string =>
      Object.hasOwn(DB_CODES, message)
        ? code(DB_CODES[message as keyof typeof DB_CODES])
        : locale === "es"
          ? message
          : fallback,
  };
}
