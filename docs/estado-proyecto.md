# Estado del proyecto · verificado el 21/12/2026

Este documento recoge lo que está hecho y lo que sigue pendiente en las tareas del responsable (R y A del [plan](pendientes.md)). Cada fila se comprobó con datos reales el 21/12/2026, solo leyendo:

- **API de Stripe** (modo de prueba, cuenta `acct_1UkUJvGclyp52KRb`).
- **API de Vercel** (proyecto `arca-marketplace`; solo nombres y tipos de variables, nunca sus valores).
- **GitHub** (ajustes del repositorio, ramas, commits y pull requests).

Lo que no se puede comprobar desde el agente se marca como **manual**. Lo que se marca como **sin verificar** no se ha revisado en esta pasada.

Detalle paso a paso de cada tarea: [guía del responsable](guia-del-responsable.md).

## Resumen

| Estado       | Tareas                                                                                                                          |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| ✅ Hecho     | R23, A5 en Preview, C15 (compra y reembolso de prueba en `dev`), `.gitignore` de `dev` (C35)                                    |
| 🟡 Parcial   | R1 (nombre de la cuenta sí; nombre público y descriptor no), R13 (clave rotada; falta la restringida), A5 en Production         |
| ⛔ Pendiente | R29 (clave de la CI para C2), A1, A2, A6, R15 (rama con tus datos), R24, A9 (`CHECKOUT_ENABLED` en Production), R28 (variables) |

## Detalle

| Tarea                                          | Estado                     | Qué se ha comprobado                                                                                                                                                                                                          | Cómo          |
| ---------------------------------------------- | -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- |
| **R1** · Nombre en Stripe                      | 🟡 Parcial                 | El nombre de la cuenta (panel) es **Glivik**. El nombre público de la empresa (`business_profile.name`) sigue **«Entorno de prueba de Arca»** y el descriptor de extracto sigue **`WWW.ARCA.COM`**.                           | API de Stripe |
| **R13** · Clave de Stripe                      | 🟡 Parcial                 | `STRIPE_SECRET_KEY` está en Preview (la clave se rotó el 11/12). Su nota en Vercel aún dice «Sustituir por clave restringida rk_test\_»: falta el cambio que pide D7.                                                         | API de Vercel |
| **C15** · Compra de prueba en `dev`            | ✅ Hecho                   | Hay un reembolso de prueba completado del 17/12, el de la compra manual de T20.                                                                                                                                               | API de Stripe |
| **C2 / R29** · Compra automática en la CI      | ⛔ Pendiente               | La prueba está en el PR #70, abierto. La clave de la CI (`E2E_STRIPE_SECRET_KEY`) pide aprobación a mano para cada reembolso, y la prueba no puede darla. Hace falta una clave solo para la CI sin esa aprobación (R29).      | GitHub        |
| **R23** · Variables de la web                  | ✅ Hecho                   | En Preview: `SUPABASE_SECRET_KEY` y `CRON_SECRET`.                                                                                                                                                                            | API de Vercel |
| **A5** · Claves de firma de Stripe             | ✅ Preview · 🟡 Production | En Preview están las tres. En Production están `STRIPE_WEBHOOK_SECRET` y `STRIPE_V2_WEBHOOK_SECRET`; falta `STRIPE_CONNECT_WEBHOOK_SECRET` (R28).                                                                             | API de Vercel |
| **A9** · `CHECKOUT_ENABLED` en Production      | ⛔ A comprobar             | Existe en Production desde el 17/12, guardada como «Sensitive»: su valor no se puede leer. Antes de publicar hay que confirmar que está vacía o en `0`; con `1` el pago se abriría.                                           | API de Vercel |
| **R28** · Variables de Production              | ⛔ Pendiente               | Production tiene `CRON_SECRET`, `SUPABASE_SECRET_KEY` y dos claves de firma. Faltan `STRIPE_SECRET_KEY`, `STRIPE_CONNECT_WEBHOOK_SECRET` y la URL de Supabase, que llegan con el proyecto `arca-prod` (R2).                   | API de Vercel |
| **R24** · Upstash como «Sensitive»             | ⛔ Pendiente               | `UPSTASH_REDIS_REST_TOKEN` y `REDIS_URL` siguen como «secreto legible». Vercel no deja marcar como sensibles las variables de la integración; la salida decidida (D7) es cambiar la contraseña en Upstash.                    | API de Vercel |
| **A1** · Rama por defecto                      | ⛔ Pendiente               | Sigue siendo `main`. Por eso no corren el CodeQL semanal ni Dependabot.                                                                                                                                                       | GitHub        |
| **A2** · Borrado de ramas                      | ⛔ Pendiente               | «Automatically delete head branches» está apagado y hay 71 ramas.                                                                                                                                                             | GitHub        |
| **A6** · Detección de claves                   | ⛔ Pendiente               | «Secret scanning» y «Push protection» están apagados.                                                                                                                                                                         | GitHub        |
| **R15** · Aviso legal                          | ⛔ Pendiente               | Decidido (D5): domicilio profesional y retirar la rama `docs/R15-aviso-legal`. La rama sigue en el repositorio público con tus datos. Quedan marcas `[PENDIENTE]` en los textos legales para el abogado y el asesor (R6, R7). | GitHub        |
| **`.gitignore` de `dev`**                      | ✅ Hecho                   | `/demos/dist` está ignorado en `dev` desde el PR #66 (C35).                                                                                                                                                                   | Git           |
| **R3** · Plan de Upstash                       | Sin verificar              | Hay que comprobar en el panel de Upstash que el plan es Free.                                                                                                                                                                 | Manual        |
| **R2, R4–R7, R9, R11, R12, R16–R22, R26, R27** | Sin verificar              | No se han revisado en esta pasada. Ver [pendientes](pendientes.md).                                                                                                                                                           | —             |

## Qué sigue pendiente, en orden

1. **R29:** clave de Stripe solo para la CI, sin aprobación de reembolsos. Desbloquea C2 (PR #70).
2. **A1, A6, A2 y R15:** rama por defecto `dev`, detección de claves, borrado automático de ramas y retirar la rama con tus datos.
3. **R13 y R1:** clave restringida en la web, y nombre público y descriptor de Stripe (`WWW.ARCA.COM` → `GLIVIK`). El nombre público puede depender de activar la empresa, y eso se revisa con el asesor (R7).
4. **R24:** cambiar la contraseña de Upstash.
5. **Producción (al publicar):** A9 (`CHECKOUT_ENABLED` apagado) y R28 (variables que faltan), con R2.
