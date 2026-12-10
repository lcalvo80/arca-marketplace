# Revisión de seguridad antes de publicar (C26, D06)

- **Fecha:** 10/12/2026
- **Rama revisada:** `dev` en el commit `2c619b6` (tras el PR #52). Los PR #53–#59, abiertos, no entran en esta revisión.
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

## Siguiente revisión

Repetirla antes de publicar en producción si entran cambios en la base de datos, y en cuanto se fusionen los PR #53–#59.
