# Runbook — Conciliación diaria con Stripe (PAY-05)

Cada día a las 5:13 (hora de Madrid), la tarea `/api/cron/conciliacion` compara Stripe con los pedidos y el libro contable. Úsalo cuando llegue la alerta `reconciliation` de Sentry o veas incidencias en **Admin → Contabilidad → Conciliación con Stripe**.

## Qué hace

1. **Recupera pagos atascados (ORD-04).** Busca los pedidos que llevan más de una hora con el pago a medias y pregunta a Stripe por su sesión de pago:
   - Si Stripe lo cobró, confirma el pedido por el mismo camino que el aviso de Stripe: da el acceso, anota el libro y envía los correos. Queda una incidencia «Aviso de Stripe perdido (recuperado)», ya resuelta, como constancia.
   - Si la sesión caducó, o el pedido nunca llegó a abrir el pago, lo marca como caducado.
2. **Compara (PAY-05).** Mira los cargos de Stripe de los últimos 3 días, los pedidos cobrados en ese tiempo y los pagos con incidencias abiertas. De cada pago compara: importe, moneda, asiento de venta, devoluciones (Stripe, pedido y libro), lo que se quedó el creador (transferencia menos lo recuperado) y las disputas. También revisa si falló alguna transferencia de Stripe a tu banco.
3. **Nunca corrige saldos.** Cada diferencia es una incidencia. Las que tienen menos de 24 horas quedan **en espera** (puede ser un aviso que aún no ha llegado). Si siguen al día siguiente, pasan a **abiertas**.

Antes de comparar, **termina las devoluciones que quedaron a medias**: si Stripe ya devolvió el dinero al comprador, recupera la parte del creador y lo anota. Si una devolución aprobada no llegó a Stripe, no la envía: avisa (`stripe-refund`) y queda en **Contabilidad → Devoluciones a medias** para que la reintente una persona.

Fuera de eso, solo **lee** de Stripe: no cobra ni devuelve dinero a compradores. Ejecutarla dos veces no duplica nada.

## Lanzarla cuando quieras

**Admin → Contabilidad → Conciliación con Stripe → «Conciliar ahora»** (finanzas o admin). Hace lo mismo que la tarea diaria y al terminar dice cuántos pagos ha revisado y qué ha encontrado. Úsalo después de arreglar una incidencia, sin esperar al día siguiente.

## Qué hacer con cada incidencia

| Incidencia                              | Qué suele pasar                                                      | Qué hacer                                                                                                                           |
| --------------------------------------- | -------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Cobrado en Stripe, pedido sin confirmar | Se perdió el aviso y la recuperación falló.                          | [Webhook caído](webhook-caido.md): reenvía el evento. Al día siguiente se resuelve sola.                                            |
| Cobro sin pedido                        | Un cobro hecho fuera de Glivik o un pedido borrado.                  | Búscalo en Stripe. Si no es de Glivik, ciérrala explicándolo; si lo es, devuélvelo desde Stripe.                                    |
| Pedido cobrado sin pago en Stripe       | El pedido figura como pagado sin cobro real.                         | Revisa el pedido en Admin → Pedidos. Si no se cobró, retira el acceso y anótalo con un ajuste.                                      |
| Importe o moneda distinta               | El precio cambió entre la cotización y el pago.                      | Compara en Stripe. Corrige con un ajuste aprobado por dos personas si hace falta.                                                   |
| Venta sin asiento en el libro           | Un pedido antiguo o un fallo al anotar.                              | Propón un ajuste con el importe y cierra la incidencia con su número.                                                               |
| Devolución que no cuadra                | Una devolución hecha en el panel de Stripe sin pasar por Glivik.     | Si el aviso `charge.refunded` no llegó, reenvíalo. Si no, ajuste.                                                                   |
| Transferencia al creador que no cuadra  | Comisión distinta o una recuperación que no se hizo (o no se anotó). | Mira la transferencia en Stripe (Connect → la cuenta del creador). Si falta recuperar, hazlo en Stripe y anótalo; si sobra, ajuste. |
| Disputa sin asiento en el libro         | No llegan los eventos de disputa.                                    | Añade `charge.dispute.created` y `charge.dispute.closed` al destino de avisos de Stripe y reenvía el evento.                        |
| Transferencia a tu banco fallida        | Datos bancarios erróneos en Stripe.                                  | Corrige la cuenta bancaria en Stripe → Ajustes → Pagos.                                                                             |

## Cerrar una incidencia

- **Se resuelve sola** si al volver a conciliar la diferencia ya no está (por ejemplo, tras reenviar un aviso).
- **Cerrar a mano:** pulsa «Me la quedo» para que quede asignada a ti y, cuando lo hayas comprobado, «Cerrar con evidencia». Escribe qué comprobaste y su referencia (número de ajuste, operación de Stripe…). El cierre queda en la auditoría.
- Cerrar no cambia ningún saldo. Si había que mover dinero, primero va un **ajuste** (lo propone una persona y lo aprueba otra).

## Informe para finanzas o el asesor

En la misma sección: «Descargar informe (CSV)» (incidencias vivas) o «con las cerradas» (todas). Se abre en cualquier hoja de cálculo.

## Si la tarea no se ejecuta

- Vercel → proyecto → _Observability → Schedules_: debe aparecer `conciliacion` activa. Vercel la enciende sola en producción, pero en las versiones de prueba (rama `dev`) nace **apagada**: elige la rama `dev` y pulsa **Enable**. Sigue encendida en los despliegues siguientes.
- Necesita `CRON_SECRET`, las claves de Stripe y `SUPABASE_SECRET_KEY` en ese entorno. Con los pagos apagados responde `{"skipped": …}` sin hacer nada.
- Para lanzarla sin entrar en la web: `curl -H "Authorization: Bearer $CRON_SECRET" https://<dominio>/api/cron/conciliacion`.

## Cierre de meses (PAY-03)

Cuando un mes ha terminado y ya está conciliado, ciérralo en **Admin → Contabilidad → Cierre de meses**.

1. La pantalla indica qué mes toca: siempre el siguiente al último cerrado (se cierran en orden, uno a uno). El mes en curso no se puede cerrar.
2. Si algo lo impide, aparece en rojo:
   - **Ajustes pendientes** de ese mes o anteriores: apruébalos o recházalos (lo decide otra persona de finanzas).
   - **Incidencias de conciliación vivas** de ese mes o anteriores: resuélvelas o ciérralas con evidencia.
   - **El libro no cuadra**: no cierres. Avisa a un admin.
3. Marca «He revisado el mes» y pulsa **Cerrar**. Queda una foto de los movimientos (debe y haber) y de los saldos al terminar el mes, y el cierre se anota en la auditoría.

Un mes cerrado **no se reabre** y no admite asientos con su fecha. Si después aparece un error de ese mes, se corrige con un ajuste en el mes abierto, aprobado por dos personas.
