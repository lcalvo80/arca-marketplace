# ADR 0002 — Stripe Connect en lugar de Shopify

- **Estado:** Aceptada
- **Fecha:** 2026-12-06

## Contexto

Glivik cobra al comprador, retiene una comisión (15 % por defecto, configurable) y paga el resto a cada creador. Se valoró Shopify como alternativa.

## Decisión

**No usar Shopify en el MVP.** Usar **Stripe Connect** con cuentas Express, Stripe Checkout alojado y Stripe Tax.

## Motivos

- Shopify está pensado para una tienda que vende sus propios productos. No reparte cobros entre muchos vendedores de forma nativa; haría falta una app de marketplace de terceros, con más coste y otra dependencia.
- Stripe Connect está hecho para marketplaces: un solo cobro al comprador, `application_fee_amount` para la comisión y transferencia automática al creador.
- Las cuentas Express delegan en Stripe la verificación de identidad (KYC) y el panel de pagos del creador.
- Checkout alojado evita construir formularios de tarjeta (menos alcance de PCI) e incluye Apple Pay, Google Pay y Link.

## Consecuencias

- La lógica de catálogo, biblioteca y entregas digitales se construye en Glivik.
- Si en el futuro se venden productos físicos de marca (merch), se valorará Shopify por separado, sin mezclarlo con el marketplace.
