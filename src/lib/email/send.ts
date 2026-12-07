import type { EmailConfig } from "./config";
import type { Email } from "./messages";

type Options = { idempotencyKey?: string; fetchImpl?: typeof fetch };

async function post(
  config: EmailConfig,
  path: string,
  body: unknown,
  options: Options,
): Promise<void> {
  const res = await (options.fetchImpl ?? fetch)(
    `https://api.resend.com${path}`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        "Content-Type": "application/json",
        ...(options.idempotencyKey
          ? { "Idempotency-Key": options.idempotencyKey }
          : {}),
      },
      body: JSON.stringify(body),
    },
  );
  if (!res.ok) throw new Error(`Resend respondió ${res.status}`);
}

/** Envía un correo con la API de Resend. Lanza un error si Resend lo rechaza. */
export async function sendEmail(
  config: EmailConfig,
  to: string,
  email: Email,
  options: Options = {},
): Promise<void> {
  await post(
    config,
    "/emails",
    { from: config.from, to: [to], ...email },
    options,
  );
}

/** Resend acepta hasta 100 correos por envío en lote. */
export const BATCH_SIZE = 100;

/**
 * El mismo correo a muchas personas, cada una en su propio mensaje (nadie ve
 * las direcciones de los demás). Va en lotes de 100.
 */
export async function sendEmailBatch(
  config: EmailConfig,
  recipients: readonly string[],
  email: Email,
  options: Options = {},
): Promise<number> {
  let batches = 0;
  for (let i = 0; i < recipients.length; i += BATCH_SIZE) {
    const chunk = recipients.slice(i, i + BATCH_SIZE);
    await post(
      config,
      "/emails/batch",
      chunk.map((to) => ({ from: config.from, to: [to], ...email })),
      {
        ...options,
        idempotencyKey: options.idempotencyKey
          ? `${options.idempotencyKey}-${batches}`
          : undefined,
      },
    );
    batches++;
  }
  return batches;
}
