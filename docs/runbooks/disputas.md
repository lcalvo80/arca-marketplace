# Runbook — Disputas y envío de pruebas (SUP-05)

Una **disputa** (o contracargo) es cuando la persona compradora pide a su banco que le devuelva un pago. Stripe retiene el importe y da una **fecha límite** para enviar pruebas. Si no se envían a tiempo, se pierde.

Usa esta guía cuando aparezca una disputa en **Admin → Disputas** o llegue la alerta `stripe-dispute-evidence` de Sentry.

## Qué hace Glivik sola

1. Al llegar el aviso `charge.dispute.created` de Stripe, Glivik anota la disputa en el libro contable (el importe pasa a «Retenido por disputas»), guarda la fecha límite y abre su ficha.
2. Reúne lo que consta del pedido y lo deja en Stripe **como borrador**, sin enviarlo:
   - qué se vendió, cuándo y por cuánto, con el enlace a la ficha;
   - el nombre de usuario y el correo de la persona compradora;
   - qué versiones de los términos y de la política de devoluciones aceptó, y cuándo pidió el acceso inmediato;
   - sus descargas después de la compra (fecha y versión);
   - sus solicitudes de devolución y lo ya devuelto.
3. Las pruebas van en inglés porque las lee el banco. Si un dato no consta, no se incluye: nada se inventa.

Si Stripe no acepta el borrador, la ficha queda como «No se pudo preparar el borrador» y llega la alerta. El envío desde Admin vuelve a intentarlo con los mismos datos.

## Qué haces tú (finanzas)

1. Entra en **Admin → Disputas**. Arriba están las pendientes, por fecha límite. Las que vencen en menos de 3 días llevan un aviso rojo.
2. Abre «Pruebas que se enviarán» y léelas. Comprueba en el panel de Stripe el motivo de la disputa (fraude, no recibido, no conforme…).
3. Si hace falta añadir algo que Glivik no sabe (una conversación de soporte, una captura), añádelo en el panel de Stripe **antes** de enviar: el borrador de Stripe y el envío de Glivik rellenan los mismos campos, así que usa los campos que Glivik deja vacíos (por ejemplo, «Additional evidence» con archivos).
4. Marca «He revisado las pruebas» y pulsa **Enviar pruebas al banco**. **Es definitivo**: Stripe solo admite un envío.

El envío queda en la auditoría con quién lo hizo. Cuando el banco decide, el aviso `charge.dispute.closed` cierra la ficha como ganada o perdida y el libro devuelve o da por perdido el importe.

## Si algo falla

| Aviso en Admin → Disputas                            | Qué hacer                                                                                                                  |
| ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| «Stripe no ha aceptado el envío»                     | Abre la disputa en el panel de Stripe. Si ya no admite pruebas (vencida o enviada), anótalo; si sí, envíala desde Stripe.  |
| «Stripe recibió las pruebas, pero no se pudo anotar» | Las pruebas ya están enviadas. Pide a un admin que revise la ficha; no vuelvas a enviar.                                   |
| La disputa no aparece                                | Puede que el aviso de Stripe no llegara: ver [Webhook caído](webhook-caido.md). La conciliación diaria también lo detecta. |

## Antes de producción

- En Stripe → Desarrolladores → Webhooks, el endpoint debe recibir `charge.dispute.created` y `charge.dispute.closed` (pendiente A5).
- La clave de Stripe necesita permiso de escritura en **Disputes** si usas una clave restringida.
- Los textos legales que se citan (términos y devoluciones) siguen pendientes de validación (R6).
