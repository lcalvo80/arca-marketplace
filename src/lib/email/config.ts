// Envío de correos con Resend (plan gratuito: 3.000 al mes). Sin clave, los
// correos se omiten sin error: la compra funciona igual.

export type EmailConfig = { apiKey: string; from: string };

export function readEmailConfig(
  env: Record<string, string | undefined> = {
    RESEND_API_KEY: process.env.RESEND_API_KEY,
    EMAIL_FROM: process.env.EMAIL_FROM,
  },
): EmailConfig | null {
  const apiKey = env.RESEND_API_KEY?.trim();
  const from = env.EMAIL_FROM?.trim();
  if (!apiKey?.startsWith("re_") || !from || !from.includes("@")) return null;
  return { apiKey, from };
}
