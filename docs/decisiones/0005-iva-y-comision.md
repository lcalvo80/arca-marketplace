# ADR 0005 — Cobro, IVA y comisión con Stripe Connect

- **Estado:** Aceptada · **a validar con asesor fiscal** antes de activar pagos reales
- **Fecha:** 2026-12-07
- **Decidido por:** agente, dentro del encargo de la Fase 5 (código listo, Stripe apagado)

## Contexto

Glivik vende artefactos digitales de creadores. La especificación pide:

- _Destination charges_ con `application_fee_amount`: Stripe cobra al comprador, Glivik se queda su comisión y el resto va a la cuenta del creador.
- Glivik actúa como vendedor ante el comprador. En la UE, una plataforma que intermedia servicios electrónicos suele ser la que declara el IVA de la venta completa.
- Precios con IVA incluido (lo normal para consumidores en Europa) y Stripe Tax para calcularlo según el país del comprador.

El problema: con un cargo con destino, la comisión se fija **al crear el pago**, pero el IVA solo se conoce **al terminarlo** (depende del país y de si el comprador es empresa con NIF). Si la comisión se calcula sobre el precio con IVA y no se reserva el IVA, Glivik tendría que pagar el IVA de su bolsillo. Con un Creador Fundador al 0 %, Glivik perdería dinero en cada venta.

## Decisión

1. **Cargo con destino**, como pide la especificación. Al crear el pago se envía una comisión _provisional_: el porcentaje del creador sobre el precio con IVA.
2. Cuando Stripe confirma el pago (webhook `checkout.session.completed`), la base de datos fija la **comisión definitiva sobre el precio sin IVA** y calcula cuánto hay que **recuperar de la transferencia al creador**: el IVA más el ajuste de comisión. El webhook hace esa recuperación (_transfer reversal_) en Stripe.
3. Resultado de cada venta:
   - Creador: precio − IVA − comisión sobre el precio sin IVA.
   - Glivik: comisión sobre el precio sin IVA + IVA (que ingresa a Hacienda).
4. Ejemplo (9 €, IVA español del 21 %, comisión 15 %):
   - IVA incluido: 1,56 €. Precio sin IVA: 7,44 €.
   - Comisión definitiva: 15 % de 7,44 € = 1,11 €.
   - Al cobrar, Stripe transfiere 7,65 € (9 € − 1,35 € provisional). Después se recuperan 1,32 €.
   - El creador se queda 6,33 €; Glivik, 2,67 € (1,56 € de IVA + 1,11 € de comisión).
5. Los importes van siempre en céntimos enteros y los redondeos favorecen al creador (`floor`).
6. La comisión se guarda en cada pedido (`orders.platform_fee_bps`), así que un cambio posterior de comisiones no altera pedidos ya hechos.
7. Comisión aplicable: la propia del creador si el admin la ha fijado; si no, la de Creador Fundador mientras dure su periodo (0 % durante 90 días para los 50 primeros); si no, la general (20 % desde la [ADR 0009](0009-decisiones-responsable.md); antes 15 %). Todo configurable en `/admin/ajustes` y `/admin/usuarios`.

## Alternativas descartadas

- **Comisión sobre el precio con IVA, sin ajuste.** Más simple, pero Glivik paga el IVA de su comisión y, con comisión 0 %, el IVA entero. Inviable.
- **Cargos y transferencias separados** (_separate charges and transfers_). Se cobra todo y se transfiere al creador la cantidad exacta tras conocer el IVA. Es más limpio fiscalmente y no necesita recuperar dinero, pero se aparta de la especificación y añade más código propio. Es la primera alternativa si el asesor lo prefiere: el cambio se limita a los parámetros del pago y al webhook.
- **`on_behalf_of` (el creador como vendedor).** El IVA sería responsabilidad de cada creador. Contradice que Glivik actúe como vendedor ante el comprador.

## Riesgos y pendientes

- **Validar con asesor fiscal:** que Glivik sea el sujeto pasivo del IVA (régimen OSS de la UE), el tratamiento de compradores empresa con NIF (inversión del sujeto pasivo: IVA 0 y la comisión sobre el total) y de compradores fuera de la UE, y la facturación.
- Stripe Tax requiere activarlo y registrar a Glivik en los países donde corresponda. Hasta entonces, `STRIPE_AUTOMATIC_TAX` queda apagado y el IVA de la venta es 0 para el cálculo (el creador recibe el precio menos la comisión).
- Si la recuperación falla (p. ej. el creador ya retiró el dinero), el webhook responde con error y Stripe lo reintenta durante 3 días. La operación es segura de repetir: mira en Stripe cuánto se ha recuperado ya.
- Reembolsos: se hacen desde el panel de Stripe marcando **«Revertir la transferencia»** y **«Reembolsar la comisión»**. El webhook `charge.refunded` retira el acceso al comprador y descuenta la venta.
