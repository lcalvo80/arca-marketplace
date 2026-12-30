# Runbook — Reembolso manual

Úsalo cuando hay que devolver el dinero de una compra (error, artefacto que no funciona, reclamación aceptada). La política está en `/legal/reembolsos`.

## 0. Lo normal: desde el admin

En **`/admin/pedidos`**, busca el pedido (número, correo, usuario o artefacto) → **Reembolsar…** → escribe el motivo → confirma. Glivik pide a Stripe el reembolso completo, recupera del creador lo que le quede de esa venta (la comisión la asume Glivik) y anota el motivo en la auditoría (`order.refund_requested`). El resto (pasar a «Reembolsado» y retirar el acceso) llega con el webhook, como en el paso 3.

Si la persona lo pidió desde su pedido, la solicitud está en **`/admin/devoluciones`**: ahí se decide con la vía que corresponda (corrección, rebaja del precio, resolución, desistimiento o rechazo motivado) y la respuesta le llega en su caso de soporte. Si Stripe rechaza el envío, la solicitud aparece como «Error de Stripe: volver a decidir».

### Si se queda a medias

Devolver tiene dos pasos: Stripe devuelve el dinero al comprador y después Glivik recupera la parte del creador. Si algo se corta en medio, la devolución aparece en **Admin → Contabilidad → Devoluciones a medias**:

- **«El comprador ya tiene su dinero»:** falta recuperar la parte del creador. La conciliación diaria lo reintenta sola; también puedes pulsar **Reintentar**.
- **«No sabemos si Stripe la recibió»:** pulsa **Reintentar**. Glivik mira primero en Stripe si ya existe y no la paga dos veces.

**No repitas esa devolución a mano en Stripe:** el comprador cobraría dos veces.

Usa los pasos de abajo solo si Stripe rechaza el reembolso y el pedido no está en «Devoluciones a medias».

## 1. Comprobar el pedido

1. Pide al comprador el número de pedido (está en `/pedidos`) o su email.
2. En Stripe → _Payments_, busca el pago. En sus _metadata_ aparecen `order_id` y `buyer_id`.

## 2. Reembolsar en Stripe

1. Abre el pago → **Refund** (Reembolsar).
2. Importe completo (para retirar el acceso tiene que ser total).
3. Marca **revertir la transferencia** al creador y **devolver la comisión de la plataforma**, para que el dinero salga de quien lo recibió y no del bolsillo de Glivik.
4. Motivo: el que corresponda.

## 3. Qué hace Glivik sola

Stripe envía `charge.refunded` al webhook y Glivik, si el reembolso es **total**:

- Pasa el pedido a «Reembolsado».
- Retira el artefacto de la biblioteca del comprador.
- Resta la venta del contador del artefacto.
- Lo registra en `/admin/auditoria` (`order.refunded`).

Un reembolso **parcial** no retira el acceso: suma lo devuelto al pedido y lo anota en el libro en proporción. Si se hace a mano en Stripe y luego otro total, el total cierra exactamente lo que quede.

## 4. Comprobar

- `/pedidos/<id>` muestra «Reembolsado».
- Si el pedido no cambia en unos minutos, el webhook no ha llegado: ver [webhook caído](webhook-caido.md).

## 5. Avisar

Escribe al comprador confirmando el reembolso (Stripe tarda 5–10 días hábiles en devolverlo a la tarjeta) y, si procede, al creador explicando el motivo.
