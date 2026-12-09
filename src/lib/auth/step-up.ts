/**
 * ¿Hay que pasar la verificación en dos pasos antes de seguir? (IAM-04)
 * Solo si la cuenta tiene un factor activo (`nextLevel` aal2) y la sesión
 * aún no lo ha usado. Sin factor no se pide nada: Stripe verifica por su
 * cuenta los cambios de datos bancarios.
 */
export function needsStepUp(
  aal: { currentLevel: string | null; nextLevel: string | null } | null,
): boolean {
  return aal?.nextLevel === "aal2" && aal.currentLevel !== "aal2";
}
