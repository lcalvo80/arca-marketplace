# Revisión de seguridad antes de publicar (C26, D06)

- **Fecha:** 10/12/2026
- **Rama revisada:** `dev` en el commit `2c619b6` (tras el PR #52). Los PR #53–#59, abiertos, no entran en esta revisión: los cubre la [segunda revisión](#segunda-revisión-c33--17122026).
- **Alcance:** base de datos (reglas por fila, permisos de columnas, funciones con privilegios), almacenamiento de archivos, rutas web, acciones del servidor, cabeceras, dependencias y secretos.
- **Método:** lectura del código y pruebas reales sobre una copia local de la base de datos con todas las migraciones, actuando como visitante, como usuario cualquiera y como creador.

## Resultado

| #   | Gravedad | Hallazgo                                                                                                                                                                                                                                                                                         | Estado                                                                                                                                 |
| --- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| S1  | **Alta** | Un visitante sin cuenta podía leer por la API pública el contenido del paquete de un artefacto **de pago**: `PROMPT.md`, `TESTS.md`, las instrucciones, el manifiesto y la ruta del ZIP. La regla de lectura de `artifact_versions` era correcta por filas, pero el permiso era de tabla entera. | **Corregido** (migración `20261226000100`). Visitantes y usuarios solo leen las columnas públicas. Prueba `26_versiones_privadas.sql`. |
| S2  | Baja     | Un visitante podía llamar a las funciones `admin_*`. Todas rechazan por dentro a quien no es del equipo, así que no había acceso real.                                                                                                                                                           | **Corregido**: ya no pueden llamarlas.                                                                                                 |
| S3  | Baja     | `version_compatibility(id)` devuelve las notas de prueba de cualquier versión, también de una no publicada, si se conoce su identificador.                                                                                                                                                       | Aceptado: son notas técnicas sin datos personales y el identificador no es adivinable.                                                 |
| S4  | Baja     | La política de seguridad de contenidos (CSP) permite scripts en línea, porque Next.js los necesita sin «nonces».                                                                                                                                                                                 | Aceptado y documentado en `src/lib/security/headers.ts`. Revisar si se activan los «nonces».                                           |
| S5  | Baja     | En Vercel, `UPSTASH_REDIS_REST_TOKEN` y `REDIS_URL` están como variables «plain»: se pueden leer en el panel.                                                                                                                                                                                    | **Pendiente del responsable**: cambiarlas a «Sensitive».                                                                               |

## Lo que está bien

- **Reglas por fila:** todas las tablas las tienen activadas. Pedidos, libro contable, tickets, devoluciones y auditoría no se pueden leer sin sesión.
- **Perfiles:** la lectura pública se limita a columnas inocuas (nombre, avatar, biografía…). La cuenta de Stripe, la comisión, el país y el bloqueo no se ven.
- **Dinero:** todo lo que anota ventas, devoluciones, avisos de Stripe y conciliación solo lo ejecuta el servidor.
- **Funciones de usuario:** cada una usa el usuario de la sesión y comprueba que el pedido, la licencia, el caso o la denuncia son suyos. Ninguna se fía de un identificador enviado desde el navegador.
- **Archivos:** los ZIP están en un espacio privado. Solo los descargan quien compró (tras pedir la descarga), el creador y moderación.
- **Demos del creador (código no confiable):** se sirven aisladas (`sandbox` sin `allow-same-origin`), sin acceso a cookies ni a la sesión.
- **Rutas web:** las tareas programadas exigen `CRON_SECRET` con comparación segura; los avisos de Stripe verifican la firma; la redirección tras entrar no deja ir a otra web.
- **Acciones con la clave maestra:** solo tras comprobar el rol, con límite por IP en los formularios sin cuenta o con verificación en dos pasos en los cobros.
- **Exportaciones CSV:** neutralizan las fórmulas (`=`, `+`, `-`, `@`).
- **Cabeceras:** HSTS, `frame-ancestors 'none'`, `nosniff`, `Referrer-Policy` y `Permissions-Policy`, con pruebas.
- **Dependencias:** `pnpm audit --prod` sin vulnerabilidades conocidas.
- **Secretos:** ninguno en el repositorio.

## Segunda revisión (C33) · 17/12/2026

- **Rama revisada:** `dev` en el commit `bd2816f` (tras el PR #64). Cubre todo lo que entró después de la primera revisión: PR #53, #54, #56, #57, #58, #59, #60, #61 y #63 (los #55, #62 y #64 solo cambian documentos).
- **Alcance:** las cinco migraciones nuevas (disputas, cierre contable, saldo negativo, marca y columnas privadas), las acciones nuevas de administración, la nueva vuelta del login por correo (`/auth/confirm`), los cambios en los avisos de Stripe y las dependencias.
- **Método:** lectura del código y de las migraciones, más las pruebas automáticas. Las pruebas de base de datos `23` a `26` (`supabase/tests/`) se ejecutan en el CI, que estaba en verde en `bd2816f`.

| #   | Gravedad | Hallazgo                                                                                                                                                                                                                                                                                                                                                                                        | Estado                                                                                                                      |
| --- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| S6  | Media    | El login por correo vuelve por `/auth/confirm` (PR #58), pero esa dirección no estaba en la lista de direcciones permitidas de la configuración local (`supabase/config.toml`) ni en el paso de producción de `docs/runbooks/dominio-glivik.md`. Supabase la habría rechazado y el enlace del correo no habría servido para entrar. No abre ningún acceso, pero bloquea el login en producción. | **Corregido**: añadida en los dos sitios. En el panel de Supabase hay que añadirla a mano al publicar (lo dice el runbook). |
| S7  | Baja     | Las pruebas de una disputa (correo y nombre de usuario del comprador, fecha de pago, aceptación de condiciones y registro de descargas) se envían a Stripe y al banco. Es lo previsto en SUP-05, pero la política de privacidad no menciona las disputas como finalidad.                                                                                                                        | **Pendiente del responsable**: añadirlo al revisar los textos legales con el abogado.                                       |
| S8  | Baja     | El enlace de acceso por correo (`token_hash`) ya no va ligado al navegador que lo pidió. Es el cambio buscado en el PR #58 para que funcione en el móvil. A cambio, quien tenga el correo puede entrar con él durante su validez (1 hora).                                                                                                                                                      | Aceptado: es el funcionamiento normal de los enlaces de acceso.                                                             |

### Lo que está bien en lo nuevo

- **Tablas nuevas** (`dispute_cases`, `ledger_periods`): reglas por fila activadas y sin permisos para visitantes ni usuarios.
- **Funciones de finanzas** (`admin_disputes`, `admin_dispute_to_submit`, `admin_dispute_submitted`, `admin_ledger_periods`, `admin_next_ledger_period`, `admin_close_ledger_period`): todas comprueban por dentro el rol de finanzas, y los visitantes sin cuenta ya no pueden llamarlas.
- **Funciones del servidor** (`dispute_facts`, `dispute_case_*`, `dispute_recovery`, `ledger_dispute_reversed`): solo las puede llamar el servidor con la clave secreta.
- **Envío de pruebas al banco:** la acción comprueba el formato de la disputa y la casilla de revisión, y la base de datos comprueba el rol y el estado antes de llamar a Stripe.
- **Recuperar la parte del creador** (C25): no se cobra dos veces aunque Stripe repita el aviso. Lo impiden tres cosas: la marca de la disputa en la reversión, la clave de idempotencia de Stripe y la clave única del asiento.
- **Columnas privadas de las versiones** (S1): `version_private_fields` solo devuelve las versiones de los artefactos del propio creador, o todas para moderación.
- **`ticket_detail`:** la nueva versión solo cambia los nombres de la marca. Las comprobaciones de acceso son las mismas.
- **Login:** la ruta de vuelta (`next`) sigue saneada con `safeNextPath`, que no deja ir a otra web.
- **Dependencias:** `pnpm audit` sin vulnerabilidades (también las de desarrollo, tras actualizar `@lhci/cli` en T13).
- **Secretos:** ninguno en el repositorio.

## Siguiente revisión

Repetirla antes de publicar en producción si entran cambios en la base de datos, en los pagos o en el login.
