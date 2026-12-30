# Soporte, reseñas y devoluciones

Requisitos: SUP-01 a SUP-06 de la [especificación V2.0](../producto/especificacion-lanzamiento-v2.md), que manda si hay diferencias.

## Objetivo

Que cualquier problema tenga respuesta, plazo y una solución acorde con la ley.

## Alcance

- **Entra:** reseñas verificadas, centro de ayuda, casos de soporte, desistimiento, devoluciones, disputas y plazos.
- **No entra:** prometer atención permanente sin capacidad real.

## Criterios de aceptación

Resumen de la aceptación de cada requisito. Las reglas y pruebas completas están en la especificación.

- **SUP-01:** solo valora quien adquirió el producto y no se ocultan críticas legítimas.
- **SUP-02:** hay ayuda desde la ficha, el pago y la biblioteca, y el formulario devuelve un número de caso.
- **SUP-03:** cada usuario ve solo sus casos y cada caso tiene responsable y plazo.
- **SUP-04:** el rechazo de una devolución se explica y se puede reclamar.
- **SUP-05:** no se devuelve más de lo cobrado ni se revierte dos veces la comisión.
- **SUP-06:** un caso vencido avisa y se escala.

## Decisiones relacionadas

- Plazos de 24 h (urgente) y 72 h (normal), y devolución si el producto no funciona: [ADR 0009](../decisiones/0009-decisiones-responsable.md). Sustituyen a la propuesta de un día hábil de la V2.0.
- Decisiones nuevas: [registro de decisiones](../decisiones.md).

## Estado

Según el repositorio a 2026-12-30. Las tareas se siguen en [pendientes.md](../pendientes.md).

- Hechos en `dev`: bloques V8 y V12, con el escalado automático de casos.
- Pendientes: adjuntos en los casos (esperan a MOD-01), página de estado del servicio y validación legal (R6).
- Pendiente de comprobar: SUP-01, que no tiene estado propio en la lista de tareas.
