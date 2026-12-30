/*
 * Registro de los paquetes rechazados (C38, E02 del documento de demos). El
 * archivo se borra como siempre; queda su huella, el paso en que se rechazó y
 * los avisos del análisis, para que moderación vea los intentos.
 */

/** Paso en que se rechazó: análisis, formato V2 o montaje del paquete final. */
export type RejectionStage = "validacion" | "formato" | "montaje";

/** Avisos que se guardan como mucho por paquete (igual que en la base de datos). */
export const MAX_STORED_FINDINGS = 50;
