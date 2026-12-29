/** Correos de una lista pegada: uno por línea o separados por comas, puntos y coma o espacios. */
export function parseEmails(
  text: string,
): { ok: true; emails: string[] } | { ok: false; error: string } {
  const emails = [
    ...new Set(
      text
        .toLowerCase()
        .split(/[\s,;]+/)
        .filter(Boolean),
    ),
  ];
  if (emails.length === 0)
    return { ok: false, error: "Escribe al menos un correo." };
  if (emails.length > 100)
    return { ok: false, error: "Como máximo, 100 correos cada vez." };
  const wrong = emails.find(
    (e) => e.length > 254 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e),
  );
  return wrong
    ? { ok: false, error: `«${wrong}» no es un correo válido.` }
    : { ok: true, emails };
}
