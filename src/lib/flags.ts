/**
 * Interruptores de producto que dependen de decisiones del responsable
 * (especificación V2.0, ADR 0008). Se leen de variables de entorno del
 * servidor: cambiar uno no exige tocar el código.
 */

type Env = Record<string, string | undefined>;

/**
 * Demo en vivo en la ficha pública. La V2.0 (SEC-02, CAT-04, E10) pide que la
 * ficha solo muestre imágenes y vídeo: el HTML del creador no se ejecuta en el
 * origen del marketplace. Solo se enciende (`LIVE_PREVIEW_ENABLED=1`) con un
 * análisis de amenazas aprobado. La vista previa del borrador para el creador
 * y la moderación no depende de este interruptor.
 */
export function livePreviewEnabled(env: Env = process.env): boolean {
  return env.LIVE_PREVIEW_ENABLED?.trim() === "1";
}
