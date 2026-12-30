# Resultado de la prueba POR-01 · 22/12/2026

**Decisión del responsable: GO** (22/12/2026), según el [protocolo POR-01](protocolo-por-01.md).

## Qué consta y qué no

| Dato                                       | Estado                                                                                                                           |
| ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| Decisión GO y su fecha                     | Consta                                                                                                                           |
| Umbral acordado antes de la prueba         | Consta: 8 de 10 en Claude web, sin fallos de seguridad y repetible ([ADR 0009](../../decisiones/0009-decisiones-responsable.md)) |
| Muestras probadas y resultado de cada una  | **No se guardó**                                                                                                                 |
| Plan de Claude, cuenta, navegador y tiempo | **No se guardó**                                                                                                                 |
| Huellas de los ZIP usados                  | **No se guardó**                                                                                                                 |
| Vídeos o capturas                          | **No se guardó**                                                                                                                 |

El responsable confirmó el 29/12/2026 que solo conserva la decisión. Este documento la archiva tal cual: la tasa sobre 10 no se puede comprobar después, y la evidencia que pide la especificación para POR-01 queda incompleta.

## Consecuencias

- El GO sigue vigente como decisión del responsable.
- Esta prueba **no** sirve para registrar compatibilidad en `/admin/compatibilidad`: no se sabe en qué plan ni con qué ZIP se hizo.
- La evidencia de los productos que se venden se consigue con la [prueba corta de compatibilidad](prueba-corta-compatibilidad.md) (tarea R31).
- Lo que sí comprueba la CI en cada cambio: los 10 `artifact.html` originales funcionan en un navegador sin red y pasan sus casos (`demos/pruebas/demos.spec.ts`).
