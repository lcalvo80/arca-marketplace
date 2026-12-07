import type { EmailConfig } from "./config";
import type { Email } from "./purchase";

/** Envía un correo con la API de Resend. Lanza un error si Resend lo rechaza. */
export async function sendEmail(
  config: EmailConfig,
  to: string,
  email: Email,
  options: { idempotencyKey?: string; fetchImpl?: typeof fetch } = {},
): Promise<void> {
  const res = await (options.fetchImpl ?? fetch)(
    "https://api.resend.com/emails",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        "Content-Type": "application/json",
        ...(options.idempotencyKey
          ? { "Idempotency-Key": options.idempotencyKey }
          : {}),
      },
      body: JSON.stringify({ from: config.from, to: [to], ...email }),
    },
  );
  if (!res.ok) throw new Error(`Resend respondió ${res.status}`);
}
