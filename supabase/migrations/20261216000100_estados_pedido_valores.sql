-- V10 (ORD-04): estados de pedido de la V2.0.
--
-- Los valores nuevos de un enum no se pueden usar en la misma transacción en
-- que se crean, así que van en su propia migración (como en 20261209000100).
--
-- · requires_action: Stripe espera una acción del comprador.
-- · processing: pago diferido iniciado; el dinero aún no ha llegado.
-- · expired: la sesión de pago caducó sin pagar.
-- · canceled: se anuló antes de pagar.
-- · refund_pending: devolución pedida, a la espera de Stripe.
-- · disputed: el comprador abrió una disputa con su banco.
alter type public.order_status add value if not exists 'requires_action';
alter type public.order_status add value if not exists 'processing';
alter type public.order_status add value if not exists 'expired';
alter type public.order_status add value if not exists 'canceled';
alter type public.order_status add value if not exists 'refund_pending';
alter type public.order_status add value if not exists 'disputed';
