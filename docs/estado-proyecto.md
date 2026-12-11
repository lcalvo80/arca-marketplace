# Estado del proyecto · verificado el 11/12/2026

Este documento recoge lo que está hecho y lo que sigue pendiente en las tareas del responsable (R y A del [plan](pendientes.md)). Cada fila se comprobó con datos reales el 11/12/2026:

- **API de Stripe** (modo de prueba, cuenta `acct_1UkUJvGclyp52KRb`).
- **API de Vercel** (proyecto `arca-marketplace`).
- **GitHub** (ramas, commits y pull requests).

Lo que no se puede comprobar desde el agente se marca como **manual**. Lo que se marca como **sin verificar** no se ha revisado en esta pasada.

Detalle paso a paso de cada tarea: [guía del responsable](guia-del-responsable.md).

## Resumen

| Estado       | Tareas                                                                                                                   |
| ------------ | ------------------------------------------------------------------------------------------------------------------------ |
| ✅ Hecho     | R13, R23, A5 (Preview), redeploy de `dev`, R15 (datos publicados en rama)                                                |
| 🟡 Parcial   | R1 (nombre de la cuenta sí; nombre público y descriptor no)                                                              |
| ⛔ Pendiente | R24 (bloqueado por la integración de Upstash), gitignore de `dev`, PR de R15 (decisión tuya), textos legales (11 marcas) |

## Detalle

| Tarea                                                | Estado                      | Qué se ha comprobado                                                                                                                                                                                                              | Cómo                     |
| ---------------------------------------------------- | --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ |
| **R1** · Nombre en Stripe                            | 🟡 Parcial                  | El nombre de la cuenta (panel) es **Glivik**. El nombre público de la empresa (`business_profile.name`) sigue **«Entorno de prueba de Arca»**. El descriptor de extracto sigue **`WWW.ARCA.COM`**.                                | API de Stripe            |
| **R13** · Clave de Stripe                            | ✅ Hecho                    | Vercel usa `sk_test_…hkCW` (generada al rotar). La clave antigua no aparece en el panel. La clave restringida `glivik` (`rk_test_…jK1Z`) tiene acceso completo por decisión del responsable.                                      | Panel de Stripe y Vercel |
| **R15** · Aviso legal                                | ✅ Datos listos · ⛔ sin PR | Los datos del titular están en `docs/R15-aviso-legal` (commit `3a64fb4`), subidos a GitHub. No hay PR abierto. Quedan **11 marcas `[PENDIENTE]`** en los textos legales, que confirman el abogado y el asesor (R6, R7).           | Git, GitHub              |
| **R23** · Variables de la web                        | ✅ Hecho                    | En Preview, rama `dev`: `SUPABASE_SECRET_KEY`, `CRON_SECRET` y `CHECKOUT_ENABLED` = `1`. `CHECKOUT_ENABLED` no existe en Production.                                                                                              | API de Vercel            |
| **A5** · Claves de firma de Stripe                   | ✅ Preview · 🟡 Production  | En Preview están las tres: `STRIPE_WEBHOOK_SECRET`, `STRIPE_CONNECT_WEBHOOK_SECRET` y `STRIPE_V2_WEBHOOK_SECRET`. En Production falta `STRIPE_CONNECT_WEBHOOK_SECRET`; se resuelve al publicar en producción.                     | API de Vercel            |
| **Destinos de avisos de Stripe**                     | ✅ Hecho                    | Destino de pagos: 7 de 7 eventos. Destino de cuentas conectadas: 2 eventos. Destino v2 `arca-dev-cuentas-v2`: 3 eventos. Todos activos.                                                                                           | API de Stripe (v1 y v2)  |
| **Redeploy de `dev`**                                | ✅ Hecho                    | Despliegue `dpl_F82bZLAQQDXYeKwA2wQo2aceZQWQ` en estado READY, desde el commit `bd2816f` (cabeza de `dev`).                                                                                                                       | API de Vercel            |
| **R24** · Upstash como «Sensitive»                   | ⛔ Pendiente                | `UPSTASH_REDIS_REST_TOKEN` y `REDIS_URL` siguen como **plain** («secreto legible»). Vercel no permite pasar a sensible las variables de la integración de Upstash. Hay que decidir: desconectar la integración o dejarlo abierto. | API de Vercel            |
| **Gitignore de `dev`**                               | ⛔ Pendiente                | `/demos/dist` no está en el `.gitignore` de `dev`. Sí está en la rama de la sesión. Por eso sale el aviso de archivos sin subir.                                                                                                  | Git                      |
| **PR de `docs/R15-aviso-legal`**                     | ⛔ Decisión tuya            | No hay ningún PR abierto para esa rama. Se abre solo si lo pides.                                                                                                                                                                 | GitHub                   |
| **R3** · Plan de Upstash                             | Sin verificar               | Hay que comprobar en el panel de Upstash que el plan es Free.                                                                                                                                                                     | Manual                   |
| **R2, R4, R5, R6, R7, R9, R11, R12, R16–R22, A1–A4** | Sin verificar               | No se han revisado en esta pasada. Ver [pendientes](pendientes.md).                                                                                                                                                               | —                        |

## Qué sigue pendiente, en orden

1. **R24:** decidir con el responsable si se desconecta la integración de Upstash.
2. **R1:** cambiar el nombre público de la empresa y el descriptor de extracto (`WWW.ARCA.COM` → `GLIVIK`). El nombre público puede depender de activar la empresa, y eso se revisa con el asesor (R7).
3. **Gitignore de `dev`:** añadir `/demos/dist` en `dev`.
4. **R15:** decidir si se abre el PR hacia `dev`, y revisar los 11 `[PENDIENTE]` con el abogado y el asesor.
5. **Producción (al publicar):** añadir `STRIPE_CONNECT_WEBHOOK_SECRET` en Production.
