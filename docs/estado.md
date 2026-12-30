# Estado del proyecto

Foto breve de dónde está Glivik. La lista completa de tareas, con prioridad y responsable, es [pendientes.md](pendientes.md); aquí solo va el resumen.

**Última actualización:** 2026-12-30, a partir del repositorio y de sus PR abiertos. No se han vuelto a comprobar Stripe, Vercel ni Supabase.

## Hecho

- En `dev`: catálogo, ficha, subida y revisión de paquetes, compra con Stripe en modo prueba, biblioteca, soporte, devoluciones, disputas y contabilidad, en español e inglés.
- Catálogo piloto: cinco productos publicados en el entorno de pruebas (C39).
- Prueba de portabilidad POR-01: GO del responsable el 22/12/2026 (C41).
- Corrección de los correos de compra y del alta de cobros, fusionada en `dev` (C47, PR #90).
- Agente de contenido de marca, fusionado en `dev` (PR #65).
- Node 26, índices de la base de datos y un solo plan de tareas (C49, C50, C52, PR #91).

## En curso

- [PR #92](https://github.com/lcalvo80/arca-marketplace/pull/92): parar ventas, piloto, indicadores y copia diaria (abierto).
- [PR #93](https://github.com/lcalvo80/arca-marketplace/pull/93): respuesta inmediata y menos esperas en toda la web (abierto).

## Pendiente

- **Antes de publicar en producción (P1):** asesor fiscal (R7) y abogado (R6), datos del aviso legal (R15), marca (R22), correo de contacto (R30), protección de ramas (A10), alertas de Sentry (R4), clave restringida de Stripe (R13) y montar producción con sus claves y copias (R2, R28, R5, A5).
- **Antes del lanzamiento público (P2):** probar en Claude los cinco productos piloto (R31), verificación en dos pasos (R32), contraseña de Upstash (R24), clave de avisos de Stripe sobrante (A11), presupuesto (R27) y tareas programadas en `dev` (A7).

## Bloqueos

- **Publicar en producción:** necesita la orden expresa «publica en producción» del responsable.
- **Abrir ventas reales:** necesita el visto bueno legal y fiscal (R6, R7) y revisar el presupuesto de 0 € al mes ([ADR 0009](decisiones/0009-decisiones-responsable.md)).
