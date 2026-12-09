/**
 * Traduce los códigos de error de los esquemas del creador (C9). Un texto que no
 * es un código conocido (p. ej. un error de la base de datos) se devuelve tal cual.
 */
type CreatorErrorKey = "maxChars" | "titleMin";

type Translator = {
  (key: CreatorErrorKey, values?: { max: number }): string;
  has(key: CreatorErrorKey): boolean;
};

export function creatorErrorText(t: Translator, message: string): string {
  const [code, arg] = message.split(":");
  const key = code as CreatorErrorKey;
  if (!/^[a-zA-Z]+$/.test(code) || !t.has(key)) return message;
  return arg === undefined ? t(key) : t(key, { max: Number(arg) });
}
