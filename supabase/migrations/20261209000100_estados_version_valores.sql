-- Especificación V2.0, MOD-04 y PKG-04: estados nuevos de una versión.
-- Van en su propia migración porque un valor nuevo de un enum no se puede usar
-- en la misma transacción en la que se crea.
--   pending      → «en revisión» (ya subida y analizada)
--   approved     → aprobada; si además es la actual, «publicada»
--   superseded   → sustituida por una versión posterior publicada
--   rejected     → rechazada con motivo
--   quarantined  → apartada por una señal de seguridad, pendiente de investigar
--   withdrawn    → retirada (legal o de seguridad); nunca vuelve
alter type public.review_status add value if not exists 'quarantined';
alter type public.review_status add value if not exists 'withdrawn';
alter type public.review_status add value if not exists 'superseded';
