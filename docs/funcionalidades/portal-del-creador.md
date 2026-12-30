# Portal del creador

Requisitos: VEN-01 a VEN-06 de la [especificación V2.0](../producto/especificacion-lanzamiento-v2.md), que manda si hay diferencias.

## Objetivo

Que un creador pueda darse de alta, publicar, vender y saber cuánto cobra.

## Alcance

- **Entra:** alta comercial, panel, editor de producto, gestión del catálogo, liquidaciones y soporte de sus productos.
- **No entra:** ver ingresos de otros creadores o datos de pago del comprador.

## Criterios de aceptación

Resumen de la aceptación de cada requisito. Las reglas y pruebas completas están en la especificación.

- **VEN-01:** solo publica productos de pago quien tiene la cuenta de cobros verificada.
- **VEN-02:** los totales coinciden con el libro contable y separan ventas, impuestos, comisión y neto.
- **VEN-03:** se puede guardar un borrador, seguir después y publicar solo cuando todo está completo.
- **VEN-04:** cambiar el precio no altera pedidos anteriores y despublicar no quita compras hechas.
- **VEN-05:** el CSV suma lo mismo que el libro contable.
- **VEN-06:** el creador responde a los casos asignados y, si vence el plazo, pasan a soporte.

## Decisiones relacionadas

- Comisión, Creadores Fundadores y saldo negativo: [ADR 0009](../decisiones/0009-decisiones-responsable.md).
- Decisiones nuevas: [registro de decisiones](../decisiones.md).

## Estado

Según el repositorio a 2026-12-30. Las tareas se siguen en [pendientes.md](../pendientes.md).

- Hechos en `dev`: VEN-06 (bloque V8) y la página de promoción (bloque V14).
- Pendiente de comprobar requisito a requisito: VEN-01 a VEN-05, que no tienen estado propio en la lista de tareas.
