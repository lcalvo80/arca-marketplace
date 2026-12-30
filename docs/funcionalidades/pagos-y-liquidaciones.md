# Pagos y liquidaciones

Requisitos: PAY-01 a PAY-06 y PRO-03 de la [especificación V2.0](../producto/especificacion-lanzamiento-v2.md), que manda si hay diferencias.

## Objetivo

Que cada céntimo se pueda explicar: qué pagó el comprador, qué se queda Glivik y qué recibe el creador.

## Alcance

- **Entra:** reparto del pago, cálculo de importes, libro contable, pagos al creador, conciliación y fiscalidad.
- **No entra:** editar saldos a mano o borrar cobros.

## Criterios de aceptación

Resumen de la aceptación de cada requisito. Las reglas y pruebas completas están en la especificación.

- **PAY-01:** se prueban cobro, comisión, transferencia, devolución y disputa en modo prueba.
- **PAY-02:** las partidas suman el total, siempre en céntimos.
- **PAY-03:** cada movimiento tiene contrapartida y un reembolso no borra el original.
- **PAY-04:** una cuenta sin verificar no cobra y los ajustes manuales necesitan doble aprobación.
- **PAY-05:** un aviso de Stripe perdido se detecta y se resuelve sin duplicar.
- **PAY-06:** un asesor fiscal firma los casos admitidos y no se vende en países sin configurar.
- **PRO-03:** la comisión queda fijada en cada pedido.

## Decisiones relacionadas

- IVA y comisión: [ADR 0005](../decisiones/0005-iva-y-comision.md).
- Comisión del 20 %, sin reservas y saldo negativo: [ADR 0009](../decisiones/0009-decisiones-responsable.md).
- Uso de Stripe: [ADR 0002](../decisiones/0002-stripe-vs-shopify.md).
- Decisiones nuevas: [registro de decisiones](../decisiones.md).

## Estado

Según el repositorio a 2026-12-30. Las tareas se siguen en [pendientes.md](../pendientes.md).

- Hechos en `dev`: libro contable, cierre mensual y conciliación (bloque V11, C21, C24, C25).
- En parte: PAY-01 y PRO-03.
- Pendientes: validación del asesor fiscal (R7), clave restringida (R13) y claves de producción (R28).
