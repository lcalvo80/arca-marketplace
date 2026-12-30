# Compra y pedidos

Requisitos: ORD-01 a ORD-06 de la [especificación V2.0](../producto/especificacion-lanzamiento-v2.md), que manda si hay diferencias.

## Objetivo

Que el comprador sepa qué paga, pague una sola vez y reciba el acceso solo cuando el pago está confirmado.

## Alcance

- **Entra:** resumen antes de pagar, creación del pedido, confirmación, estados, correo de compra, duplicados y productos gratuitos.
- **No entra:** carrito con varios vendedores y suscripciones (PRO-06).

## Criterios de aceptación

Resumen de la aceptación de cada requisito. Las reglas y pruebas completas están en la especificación.

- **ORD-01:** el importe del pago coincide con el calculado por el servidor y se guarda la versión de los textos aceptados.
- **ORD-02:** manipular el importe no cambia el precio y un doble clic no cobra dos veces.
- **ORD-03:** visitar la página de éxito sin pagar no da acceso y un aviso repetido no duplica nada.
- **ORD-04:** un pago fallido no da licencia y se puede reintentar.
- **ORD-05:** el correo de compra se reintenta si falla, sin deshacer el pago.
- **ORD-06:** se avisa si ya se tiene la licencia y lo gratuito no pide tarjeta.

## Decisiones relacionadas

- Compra apagada hasta el visto bueno legal y fiscal: [ADR 0008](../decisiones/0008-especificacion-v2.md).
- Glivik como vendedora y política de devolución: [ADR 0009](../decisiones/0009-decisiones-responsable.md).
- Decisiones nuevas: [registro de decisiones](../decisiones.md).

## Estado

Según el repositorio a 2026-12-30. Las tareas se siguen en [pendientes.md](../pendientes.md).

- Hechos en `dev`, con Stripe en modo prueba: ORD-01 a ORD-04 (bloque V10).
- ORD-05: corregido en `dev` (C47).
- Pendiente de comprobar: ORD-06, que no tiene estado propio en la lista de tareas.
