# Runbook — Parar las ventas y piloto por invitación (GTM-05, TST-05)

Todo está en **Admin → Ventas y piloto** (solo admin). Los cambios son inmediatos: no hace falta tocar Vercel ni volver a desplegar.

## Parar las ventas

Úsalo si algo va mal con los cobros, los accesos o un producto que se está vendiendo.

1. Escribe el motivo (al menos 10 caracteres). Queda en la auditoría; los compradores no lo ven.
2. Pulsa **Detener las ventas**.
3. Compruébalo: abre la ficha de un producto de pago. El botón de comprar sale apagado con el texto «Hemos detenido las ventas un momento».

Qué pasa mientras están detenidas:

| Sigue funcionando                                                  | Se detiene                            |
| ------------------------------------------------------------------ | ------------------------------------- |
| Descargar lo ya comprado, productos gratuitos, devoluciones, ayuda | Empezar o retomar una compra de pago  |
| Los avisos de Stripe y la conciliación                             | Pedir una cotización nueva al comprar |

**Quien ya tenía abierta la página de pago de Stripe puede terminar su compra**, y recibe su acceso. Esas páginas caducan solas a los 30 minutos. Si no quieres esas ventas, devuélvelas después ([reembolso manual](reembolso-manual.md)).

Para volver a vender: escribe el motivo y pulsa **Reanudar las ventas**. Si la pantalla dice «Sin activar», falta `CHECKOUT_ENABLED` o alguna clave de Stripe en Vercel: el panel puede cerrar las ventas, pero no abrirlas.

## Piloto por invitación

1. **Primero invita.** Pega los correos (los que cada persona usa para entrar en Glivik). Marca «También pueden vender» solo para creadores.
2. Avísales tú: Glivik **no** les envía ningún correo.
3. Pulsa **Limitar a personas invitadas**.

Con el piloto cerrado, el catálogo se sigue viendo, pero solo las personas invitadas compran, consiguen productos gratuitos o se hacen creadoras. Quien ya compró o ya era creador conserva lo suyo. Retirar una invitación no quita lo que esa persona ya consiguió.

Para abrir a todo el mundo: **Abrir a todos**. La lista se guarda por si vuelves a cerrarlo.

## Quién lo hizo

**Admin → Auditoría** guarda cada cambio: quién, cuándo y el motivo.
