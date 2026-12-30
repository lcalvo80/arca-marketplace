# Administración

Requisitos: ADM-01 a ADM-06 de la [especificación V2.0](../producto/especificacion-lanzamiento-v2.md), que manda si hay diferencias.

## Objetivo

Que el equipo opere Glivik desde un solo sitio, con cada acción registrada.

## Alcance

- **Entra:** panel de operación, usuarios, catálogo, finanzas, configuración, auditoría y contenidos de ayuda.
- **No entra:** entrar como otro usuario sin controles, editar saldos y ver contraseñas.

## Criterios de aceptación

Resumen de la aceptación de cada requisito. Las reglas y pruebas completas están en la especificación.

- **ADM-01:** los recuentos coinciden con la base de datos y moderación no ve datos financieros que no necesita.
- **ADM-02:** cada acción sensible sobre un usuario pide un motivo.
- **ADM-03:** cambiar una categoría no rompe direcciones; retirar un producto lo quita del catálogo y del pago.
- **ADM-04:** un ajuste exige un asiento compensatorio y la intervención de otra persona.
- **ADM-05:** los cambios de configuración guardan autor, valor anterior, valor nuevo y fecha.
- **ADM-06:** la auditoría guarda autor, acción, objeto, fecha y resultado, sin secretos.

## Decisiones relacionadas

- Comisión ajustable desde administración: [ADR 0008](../decisiones/0008-especificacion-v2.md).
- Decisiones nuevas: [registro de decisiones](../decisiones.md).

## Estado

Según el repositorio a 2026-12-30. Las tareas se siguen en [pendientes.md](../pendientes.md).

- En `dev` existen las secciones de `/admin`, entre otras usuarios, categorías, revisión, soporte, pedidos, contabilidad, devoluciones, disputas, auditoría y ajustes.
- En curso: parar ventas, piloto e indicadores (PR #92).
- Pendiente de comprobar requisito a requisito: ADM-01 a ADM-06, que no tienen estado propio en la lista de tareas.
