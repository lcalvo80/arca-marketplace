# Runbook — Copias de seguridad y recuperación (NFR-06)

Objetivo: perder como mucho **24 horas** de datos (RPO) y recuperar el servicio en **4 horas** o menos (RTO).

## Qué hay

Cada noche, hacia las 2:41 UTC, la tarea **Copia diaria** de GitHub ([Actions → Copia diaria](https://github.com/lcalvo80/arca-marketplace/actions/workflows/copia-diaria.yml)):

1. Copia la base de datos y todos los archivos (paquetes, imágenes y avatares) de `arca-dev`.
2. Cifra la copia con la contraseña `BACKUP_PASSPHRASE`.
3. La guarda 14 días en la página de esa ejecución.
4. **Ensaya la recuperación** con esa misma copia en un Supabase vacío, sin tocar el de verdad: compara las filas de cada tabla, el cuadre del libro contable, la huella de cada paquete y las reglas de acceso. El resultado, con los tiempos, sale en el resumen de la ejecución.

Si algo falla, GitHub avisa por correo. También se puede lanzar a mano con **Run workflow**.

La copia no incluye las sesiones abiertas ni los códigos de un solo uso: después de restaurar, cada persona vuelve a entrar.

## Activarla (una vez)

1. Crea una contraseña larga (30 caracteres o más) en tu gestor de contraseñas. **Sin ella, la copia no se puede abrir nunca**: guárdala allí, no solo en GitHub.
2. GitHub → _Settings → Environments → development → Add environment secret_: nombre `BACKUP_PASSPHRASE` y esa contraseña.

Mientras no exista, el ensayo se hace igual, pero la copia no se guarda.

> El repositorio es público, así que cualquiera con cuenta de GitHub puede descargar la copia cifrada. Sin la contraseña no puede leerla. `arca-dev` tiene datos de prueba, salvo las pocas cuentas reales con las que se entra a probar (correo y nombre). **La copia de producción no se guardará aquí**: necesita un destino privado (R5).

## Pendiente para producción (R5)

- Elegir el destino privado de la copia, fuera de Supabase, y crear el mismo trabajo para el entorno `production`.
- Con ventas reales, valorar el plan Pro de Supabase: sus copias se restauran desde el panel. No incluyen los archivos, así que esta copia seguiría haciendo falta.
- GitHub apaga las tareas programadas de un repositorio público si pasa 60 días sin cambios.

## Recuperar de verdad

1. Si el problema vino de un despliegue, empieza por el [rollback](rollback.md): casi nunca hace falta restaurar.
2. [Para las ventas](parar-ventas.md).
3. Descarga la copia más reciente con el ensayo correcto (_Actions → Copia diaria → Artifacts_) y descífrala: `gpg -d glivik-….tar.gpg | tar -xz -C copia`.
4. Crea un proyecto **nuevo** de Supabase en Fráncfort. No restaures encima del dañado: puede hacer falta para saber qué pasó.
5. Aplica los archivos en el mismo orden que [`scripts/copias/ensayo.sh`](../../scripts/copias/ensayo.sh): `roles.sql`, `estructura.sql`, `datos.sql` (con los disparadores apagados), `extras.sql`, las migraciones y, por último, los archivos.
6. Cambia en Vercel las variables de Supabase al proyecto nuevo y vuelve a desplegar. Repite los ajustes de acceso (Google y correo) de la guía de [Supabase](supabase.md).
7. **Recupera los pagos posteriores a la copia:** reenvía sus avisos desde Stripe ([webhook caído](webhook-caido.md)) y pulsa **Conciliar ahora** en Admin → Contabilidad hasta que no queden diferencias. Un cobro cuyo pedido se perdió sale como «Cobro sin pedido».
8. Reanuda las ventas y apunta aquí lo que se perdió y lo que se tardó.

## Ensayos

La prueba `copias` de la CI crea una copia, la restaura y comprueba que una copia estropeada no pasa. Para repetirla en tu ordenador: `supabase start` y `scripts/copias/prueba.sh`.

| Fecha      | Dónde                       | Resultado                                                                          |
| ---------- | --------------------------- | ---------------------------------------------------------------------------------- |
| 29/12/2026 | Supabase local (datos demo) | Correcto. 57 tablas y los archivos, en 35 segundos. Detecta un paquete estropeado. |
