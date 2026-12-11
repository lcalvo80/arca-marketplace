# Guía del responsable: lo que depende de ti

Todo lo que el agente no puede hacer solo: crear o cambiar cuentas, poner claves, contratar servicios y tomar decisiones. Está ordenado por lo que desbloquea antes. Cada tarea lleva su número del [plan](pendientes.md) (R = responsable, A = ajustes de cuentas).

Actualizado el 11/12/2026.

## Estado y pendientes (11/12/2026)

Revisado contra el [plan](pendientes.md) y la configuración real de Vercel y Stripe en modo de prueba.

**Hecho desde la última versión:**

- **R23:** las tres variables están en Vercel (Preview, rama `dev`): `SUPABASE_SECRET_KEY`, `CRON_SECRET` y `CHECKOUT_ENABLED` = `1`. Falta el Redeploy de `dev` (ver abajo).
- **R15:** datos del titular para el aviso legal, publicados en la rama `docs/R15-aviso-legal` (sin PR).

**Pendiente, en este orden:**

1. **R13 · Clave de Stripe.** Casi hecho. Stripe muestra dos claves: la `sk_test_…hkCW` (Full access, generada al rotar) y la restringida `glivik` (`rk_test_…jK1Z`, agente). La antigua, pegada en el chat, ya no aparece. Decisión del responsable (11/12): la clave `glivik` se queda con acceso completo, sin recortar permisos. Falta confirmar qué clave está en Vercel en `STRIPE_SECRET_KEY` (Preview). Si no es la nueva, pégala tú como Sensitive. Después, Redeploy de `dev`.
2. **A5 · Claves de firma de Stripe.** En Preview falta `STRIPE_V2_WEBHOOK_SECRET` (destino `arca-dev-cuentas-v2`). `STRIPE_WEBHOOK_SECRET` y `STRIPE_CONNECT_WEBHOOK_SECRET` sí están. En Production hay `STRIPE_V2_WEBHOOK_SECRET`, pero no `STRIPE_CONNECT_WEBHOOK_SECRET`; esto se resuelve al publicar en producción.
3. **Redeploy de `dev`.** Hacerlo después de R13, A5 y R23: Vercel → Deployments → el último de `dev` → «⋯» → Redeploy.
4. **R24 · Upstash como «Sensitive».** Bloqueado: Vercel no permite pasar a «sensible» las variables que gestiona la integración de Upstash, ni desde el formulario ni por API. Opciones: desconectar la integración del proyecto y crear las dos variables a mano como «Sensitive», o dejarlo como hallazgo abierto. Después, rotar el token en Upstash (R3).
5. **R1 · Nombre de la cuenta de Stripe.** Sigue «Entorno de prueba de Arca». Stripe no permite cambiarlo con la clave, así que hay que hacerlo en el panel (ver R1).
6. **R15 · Textos legales.** Quedan 11 marcas `[PENDIENTE]` (correo de privacidad y de soporte, región de Supabase, ley aplicable, plazos de conservación…) que confirman el abogado y el asesor (R6 y R7).
7. **Decisión tuya:** abrir un PR de `docs/R15-aviso-legal` hacia `dev`. No se abre hasta que lo pidas.
8. **`.gitignore` de `dev`.** Añadir `/demos/dist` (ya está en esta rama). Así deja de salir el aviso de archivos sin subir.

## Reglas para todas las tareas

- **Las claves nunca se pegan en el chat**, ni en un correo, ni en el código. Se copian directamente del servicio (Stripe, Supabase…) a Vercel o a GitHub. Si una clave pasa por el chat, hay que cambiarla (es lo que pasó con R13).
- En Vercel, marca cada clave como **Sensitive** al crearla: así nadie puede volver a leerla.
- Las variables de **pruebas** van en Vercel en **Preview** (rama `dev`). Las de **producción**, en **Production**, y solo cuando des la orden «publica en producción».
- Después de cambiar variables en Vercel hay que **volver a desplegar**: Vercel → proyecto → **Deployments** → el último de `dev` → menú «⋯» → **Redeploy**.
- Cuando termines una tarea, basta con escribirme «hecho R13» (o el número que sea). Yo compruebo que funciona y sigo con lo que dependía de ella.

## Resumen

| Bloque                             | Tareas                     | Qué desbloquea                                                  | Tiempo aprox.                   |
| ---------------------------------- | -------------------------- | --------------------------------------------------------------- | ------------------------------- |
| 1. Compra de prueba en `dev`       | R13, A5, R23 (y R1)        | Probar una compra real con Stripe de pruebas (C2, C15)          | 30 min                          |
| 2. Seguridad y limpieza            | R24, A1, A2, R3            | Cerrar el hallazgo S5 y ordenar GitHub                          | 15 min                          |
| 3. Catálogo piloto (V13)           | Decisiones y prueba manual | Publicar las cinco demos en staging (C36) y la prueba en Claude | 1 h + decisiones                |
| 4. Antes de publicar en producción | R2, R5, R4, R15, R22       | La orden «publica en producción»                                | 2–3 h, más la marca             |
| 5. Antes del lanzamiento público   | R6, R7, R12                | Vender de verdad                                                | Depende del abogado y el asesor |
| 6. Opcional                        | R9, R11                    | Vista previa en dominio propio; entrar con Google o GitHub      | 30 min cada una                 |

---

## Bloque 1 · Compra de prueba en `dev` (P1)

Con estas tres tareas puedo hacer una compra completa en la web de pruebas con la tarjeta de pruebas de Stripe, devolverla y comprobar correos, licencia y contabilidad (C15 y C2). Las pruebas automáticas ya pasan con pagos simulados, pero falta el circuito real con Stripe.

### R13 · Cambiar la clave secreta de Stripe y usar una restringida

**Por qué:** la clave de pruebas actual se pegó en el chat, así que hay que darla por vista. Una clave «restringida» solo puede hacer lo que la web necesita.

1. Entra en [dashboard.stripe.com](https://dashboard.stripe.com) y comprueba que arriba pone **modo de prueba** (_Test mode_).
2. **Desarrolladores → Claves de API**. En la **clave secreta** (`sk_test_…`), pulsa **⋯ → Cambiar clave** (_Roll key_) y elige que caduque **ahora**.
3. En la misma página, **Crear clave restringida**. Nombre: `glivik-dev`. Permisos de **escritura** en: Checkout Sessions, Refunds, Transfers (para recuperar la parte del creador en devoluciones), Disputes (para enviar pruebas), y en Connect: Accounts y Account Links. **Lectura** en: Charges, Payment Intents y Payouts. El resto, **ninguno**. Son exactamente las operaciones que usa la web.
4. Copia la clave nueva (`rk_test_…`) y pégala en **Vercel → proyecto → Settings → Environment Variables**: `STRIPE_SECRET_KEY`, entorno **Preview**, rama `dev`, marcada como **Sensitive**. Sustituye a la anterior.

**Qué necesito de ti:** solo que me avises. Si al probar falta algún permiso, te diré cuál añadir.

### R1 · Renombrar la cuenta de prueba de Stripe

En Stripe → **Ajustes → Datos de la empresa** y **Connect → Ajustes → Marca**: cambia «Arca» por «Glivik». Es lo que verán los creadores al dar de alta sus cobros.

### A5 · Las tres claves de firma de los avisos de Stripe

**Por qué:** Stripe avisa a la web de cada pago, devolución o alta de creador. La web solo hace caso si el aviso viene firmado con la clave correcta. Los tres destinos ya existen en Stripe; falta copiar sus claves a Vercel.

1. Stripe (modo de prueba) → **Desarrolladores → Webhooks** (o **Destinos de eventos**).
2. Abre cada destino, pulsa **Mostrar** en «Clave de firma» (`whsec_…`) y cópiala a Vercel (Preview, rama `dev`, **Sensitive**):

| Destino en Stripe                                                  | Variable en Vercel              |
| ------------------------------------------------------------------ | ------------------------------- |
| Eventos de tu cuenta (`checkout.session…`, `charge.refunded`…)     | `STRIPE_WEBHOOK_SECRET`         |
| Eventos de cuentas conectadas (`account.updated`, `payout.failed`) | `STRIPE_CONNECT_WEBHOOK_SECRET` |
| Eventos v2 de cuentas (`v2.core.account…`)                         | `STRIPE_V2_WEBHOOK_SECRET`      |

**Qué necesito de ti:** que me avises. Yo compruebo que los avisos llegan.

### R23 · Dos claves de la web en Vercel

**Por qué:** sin ellas, la web de pruebas no envía sus propios correos (compra, avisos), no ejecuta las tareas programadas (conciliación diaria, resúmenes) ni puede cobrar.

En **Vercel → Settings → Environment Variables**, entorno **Preview**, rama `dev`, todas **Sensitive**:

| Variable              | De dónde sale                                                                                                                                       |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `SUPABASE_SECRET_KEY` | Supabase → proyecto **arca-dev** → **Project Settings → API Keys** → **Secret keys** → la clave `sb_secret_…` (créala si no hay ninguna).           |
| `CRON_SECRET`         | Una contraseña larga e inventada (32 caracteres o más, sin espacios). Genérala con tu gestor de contraseñas. No hace falta guardarla en otro sitio. |
| `CHECKOUT_ENABLED`    | `1`. Solo en **Preview**: abre las compras en la web de pruebas. **En Production no se pone** hasta que el abogado y el asesor den el visto bueno.  |

Después, **Redeploy** del último despliegue de `dev`.

**Qué necesito de ti:** que me avises cuando estén R13, A5 y R23. Entonces hago la compra de prueba completa y te enseño el resultado.

---

## Bloque 2 · Seguridad y limpieza (cuando puedas)

### R24 · Dos claves de Upstash como «Sensitive»

Vercel las marca como «secreto legible» (hallazgo S5 de la revisión de seguridad).

1. Vercel → **Settings → Environment Variables**.
2. Busca `UPSTASH_REDIS_REST_TOKEN` y `REDIS_URL`. En cada una: **⋯ → Edit**, activa **Sensitive** y guarda. Si Vercel no deja cambiarlo, bórrala y vuelve a crearla con el mismo valor (cópialo de Upstash → tu base → **REST API**) marcando **Sensitive**.
3. **Redeploy** de `dev`.

### R3 · Comprobar el plan de Upstash

En [console.upstash.com](https://console.upstash.com) → tu base de datos: comprueba que el plan es **Free**. Opcional: **Reset password/token** (la clave pasó por el chat); si lo haces, actualiza también las dos variables de R24.

### A1 · La rama por defecto de GitHub pasa a ser `dev`

GitHub → repositorio `arca-marketplace` → **Settings → General → Default branch** → icono de las dos flechas → elige `dev` → **Update**.

### A2 · Borrar ramas al fusionar

1. **Settings → General → Pull Requests**: marca **Automatically delete head branches**.
2. **Code → Branches**: borra con la papelera las que pongan «Merged». No borres `main` ni `dev`.

**Qué necesito de ti:** nada; avísame y lo compruebo.

---

## Bloque 3 · Catálogo piloto (V13)

Las cinco demos están construidas y probadas ([demos/](../demos/README.md)). Para publicarlas en la web de pruebas (C36) y luego en producción, necesito estas **decisiones tuyas**:

| Decisión               | Opciones                                                                                           | Mi recomendación                                                 |
| ---------------------- | -------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| **Precios**            | Los del documento (29 €, 19 €, 19 €, 9 € y gratis) u otros                                         | Los del documento para el piloto; se pueden cambiar sin revisión |
| **Cuenta que publica** | Tu cuenta de creador (D07: «el responsable prepara los primeros artefactos») o una cuenta «Glivik» | Tu cuenta, como dice D07                                         |
| **Licencia**           | Texto actual de `LICENSE.md` («© 2026 Luis Calvo», uso personal)                                   | Llevarlo al abogado con R6; mientras, sirve para staging         |

Y una **prueba que solo puedes hacer tú** (C02 y E07): comprobar que las demos se reconstruyen en Claude con una cuenta distinta de la que las creó.

1. Entra en Claude con **otra cuenta** (vale una gratuita; si tienes una Pro, prueba en las dos).
2. Descomprime un ZIP de las demos, abre una conversación nueva, adjunta `artifact.html` y `TESTS.md`, y pega el texto de `PROMPT.md`.
3. Comprueba los casos de `TESTS.md` (son cinco o seis por demo).
4. Dime para cada demo: plan (Free o Pro), web o móvil, fecha y si funciona. Con eso relleno la matriz de compatibilidad. **Sin esta prueba, la ficha seguirá diciendo «sin verificar»**, que es lo correcto.

La captura móvil (390 px) y el vídeo corto de cada ficha los puedo preparar yo; solo dime si quieres vídeo con voz o sin ella (el documento recomienda sin audio).

---

## Bloque 4 · Antes de publicar en producción

Nada de esto hace falta para seguir probando en `dev`. Sí antes de la orden «publica en producción».

### R2 · Supabase de producción (`arca-prod`)

1. [supabase.com/dashboard](https://supabase.com/dashboard) → **New project**. Nombre `arca-prod`, región **Central EU (Frankfurt)**, plan según R5. Guarda la contraseña de la base de datos en tu gestor.
2. GitHub → **Settings → Environments → New environment** → `production`. Dentro, igual que hiciste con `development` (R25):
   - Secret `SUPABASE_ACCESS_TOKEN` (Supabase → tu avatar → **Account → Access Tokens**).
   - Secret `SUPABASE_DB_PASSWORD` (la del paso 1).
   - Variable `SUPABASE_PROJECT_ID` (Supabase → **Project Settings → General → Project ID**).
3. Vercel → **Environment Variables**, entorno **Production**: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` y `SUPABASE_SECRET_KEY` (**Sensitive**), sacadas de `arca-prod` como en la [guía de Supabase](runbooks/supabase.md) §3. Añade también un `CRON_SECRET` nuevo, distinto del de pruebas.
4. Supabase `arca-prod` → **Authentication → URL Configuration**: Site URL `https://glivik.com` y las direcciones de vuelta de la guía de Supabase §4 con `glivik.com`.

**Qué necesito de ti:** que me avises. Yo aplico la estructura, subo las plantillas de correo, configuro el envío por Resend y compruebo las reglas de acceso.

### R5 · Copias de seguridad de producción

Decide una de estas dos ([detalle](runbooks/copias-de-seguridad.md)):

| Opción                   | Ventaja                                         | Inconveniente                                              |
| ------------------------ | ----------------------------------------------- | ---------------------------------------------------------- |
| **Plan Pro de Supabase** | Copias diarias de 7 días, restaurar con un clic | Coste mensual (unos 25 $); hoy el presupuesto es 0 € (R16) |
| **Copia propia semanal** | Gratis                                          | Hay que vigilar que se hace y probar a restaurarla         |

**Qué necesito de ti:** la decisión. Con la segunda, preparo una tarea automática semanal y te digo dónde guardarla cifrada.

### R4 · Alertas de Sentry

Sentry ya recibe los errores. Faltan tres reglas para que te avise por correo. Los pasos exactos, con la lista de etiquetas, están en [activar-observabilidad](runbooks/activar-observabilidad.md) («Alertas (R4)»):

1. **Dinero:** aviso al momento si falla algo de cobros, devoluciones o contabilidad.
2. **Errores nuevos:** un correo por cada fallo nuevo.
3. **Picos:** si un error se repite más de 10 veces en una hora.

Después entra en la web de pruebas como admin → **Admin → Ajustes → Alertas de errores → Enviar un error de prueba**, y comprueba que te llega el correo.

**Qué necesito de ti:** que me digas si llegó el correo de prueba.

### R15 · Tus datos para el aviso legal

La ley exige que la web diga quién la gestiona. Necesito:

- Nombre y apellidos.
- NIF.
- Dirección (puede ser profesional o un apartado; no hace falta tu domicilio si tienes otra).
- Correo de contacto (por ejemplo `hola@glivik.com`).

Son datos que se publicarán en la web, así que puedes dármelos por el chat. Recuerda que el asesor tiene que confirmar el encaje fiscal sin alta de autónomo (R7).

### R22 · Registrar la marca «Glivik»

1. Busca «Glivik» en [OEPM (localizador de marcas)](https://consultas2.oepm.es/LocalizadorWeb/) y en [EUIPO (TMview)](https://www.tmdn.org/tmview/), clases **9** (software), **35** (marketplace) y **42** (servicios en línea).
2. Si está libre, solicítala: en la OEPM (España) o en la EUIPO (toda la UE, más cara). Un agente de la propiedad industrial puede hacerlo por ti.

**Qué necesito de ti:** el resultado de la búsqueda. Si aparece algo parecido, no cambies nada todavía y lo vemos.

---

## Bloque 5 · Antes del lanzamiento público

### R6 · Abogado y R7 · Asesor fiscal

Lleva [preguntas-abogado-asesor.md](producto/preguntas-abogado-asesor.md): tiene las preguntas concretas (textos legales, condiciones de Anthropic, IVA del art. 9 bis, autofacturación, retenciones, Glivik como vendedora, licencia de las demos).

**Qué necesito de ti:** sus respuestas por escrito. Con ellas ajusto los textos y, si el asesor lo confirma:

- **Stripe Tax:** en Stripe → **Tax → Ajustes**, pon la dirección fiscal y los registros que diga el asesor. Hasta entonces el IVA se queda apagado (si se enciende sin registros, Stripe cobra 0 € de IVA sin avisar).
- **Facturas:** en Stripe → **Ajustes → Facturas**, numeración y datos del emisor que indique el asesor.
- **Stripe en modo real:** repetir los bloques 1 y R13 con claves `sk_live_…`/`rk_live_…` en **Production**. Stripe revisará la cuenta antes de permitir cobros. Esto solo tras «publica en producción».

### R12 · Redes y comunidad

Crea las cuentas de Glivik que quieras usar (por ejemplo X, LinkedIn, Instagram, Discord y Product Hunt) con el correo `hola@glivik.com`.

**Qué necesito de ti:** los enlaces públicos de cada perfil, para ponerlos en el pie de la web y en los textos de lanzamiento.

---

## Bloque 6 · Opcional

### R9 · Dominio separado para la vista previa

Solo si algún día se activa la demo ejecutable en la ficha (hoy está apagada por seguridad). Compra un dominio distinto (por ejemplo `glivik-preview.com`) en Hostinger y avísame: yo configuro el DNS y Vercel.

### R11 · Entrar con Google y GitHub

Pasos en la [guía de Supabase](runbooks/supabase.md) §5. Necesitas crear una «aplicación OAuth» en Google Cloud y otra en GitHub y pegar su ID y secreto **directamente en Supabase** (Authentication → Providers), nunca en el chat.

---

## Ya hecho (para que no lo repitas)

R3 (Upstash conectado), R8 (Glivik y glivik.com), R10 y R21 (correos desde @glivik.com), R16 (presupuesto 0 €), R17 (repositorio público y CI), R18 (sin reservas), R19 (plantillas de acceso), R20 (DNS), R25 y A3 (migraciones automáticas en arca-dev), A4 (pase de protección para Stripe).
