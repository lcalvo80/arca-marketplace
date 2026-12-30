# Ajustes de cuentas (A1–A7)

Siete ajustes de GitHub, Vercel y Stripe que solo puede hacer el responsable. Unos 15 minutos en total. Decisión en la [ADR 0009](../decisiones/0009-decisiones-responsable.md).

## A1 · GitHub: la rama por defecto pasa a ser `dev`

Para qué: los PR se abren contra `dev` sin tener que elegirlo cada vez. Además, GitHub solo lee de la rama por defecto el análisis de seguridad semanal (CodeQL) y la configuración de Dependabot. Hoy esa rama es `main`, que está vacía, así que ninguno de los dos se ha ejecutado nunca (comprobado el 17/12).

1. Abre el repositorio `arca-marketplace` en GitHub y entra en **Settings** (Configuración).
2. En **General**, apartado **Default branch**, pulsa el icono de las dos flechas.
3. Elige `dev` y confirma con **Update** y **I understand, update the default branch**.

## A2 · GitHub: borrar ramas al fusionar y limpiar las viejas

Para qué: que no se acumulen ramas ya fusionadas (el agente no tiene permiso para borrarlas).

1. En **Settings → General**, baja a **Pull Requests**.
2. Marca **Automatically delete head branches**. Se guarda solo.
3. Entra en la pestaña **Code → Branches** (o en `…/branches/all`).
4. Borra con el icono de la papelera las ramas que ya estén fusionadas («Merged»). No borres `main` ni `dev`.

## A3 · GitHub: entorno `development`

Para qué: guardar aparte los secretos de pruebas que usa CI.

1. En **Settings → Environments**, pulsa **New environment**.
2. Nombre: `development`. Pulsa **Configure environment**.
3. En **Deployment branches and tags**, elige **Selected branches** y añade `dev`.
4. En **Environment secrets**, añade los de pruebas que te pida el agente (nunca los pegues en el chat).

## A4 · Vercel: dominio fijo para `dev` y protección activa

Para qué: tener siempre la misma dirección de pruebas y que nadie de fuera la vea.

1. En Vercel, abre el proyecto `arca-marketplace` → **Settings → Domains**.
2. Comprueba que existe `arca-marketplace-git-dev-…vercel.app` asignado a la rama `dev`. Si no, **Add Domain**, escribe uno y en **Git Branch** pon `dev`.
3. En **Settings → Deployment Protection**, comprueba que **Vercel Authentication** está activado para **Preview** («Standard Protection»).

## A5 · Stripe: un webhook por entorno

Para qué: que los avisos de pago de pruebas no lleguen a producción y al revés.

1. Los de pruebas (`dev`) ya están creados en modo test. Solo falta copiar sus tres claves `whsec_…` a Vercel (ver [activar-stripe](activar-stripe.md)).
2. Los de producción se crean **cuando exista la sociedad** (D01) y se active el modo live: el agente te dará los pasos entonces.

## A6 · GitHub: avisar si se sube una clave por error

Para qué: el repositorio es público (D5). Si alguien sube una clave por descuido, GitHub la detecta y bloquea el envío. Es gratis en repositorios públicos.

1. En **Settings**, entra en **Code security** (o «Advanced Security»).
2. Activa **Secret scanning** y, dentro, **Push protection**.
3. En la misma página, activa también **Dependabot alerts** (es la tarea T08).

## A7 · Vercel: tareas programadas en `dev` (opcional)

Para qué: la web tiene cuatro tareas que se ejecutan solas (resumen semanal, escalado de soporte, conciliación diaria con Stripe y limpieza de subidas). Vercel solo las enciende en Producción, que hoy sirve una versión antigua sin ellas; en Preview las crea apagadas. Actívalas en `dev` solo si quieres probarlas antes de publicar.

1. En Vercel, abre el proyecto `arca-marketplace` y entra en **Schedules**.
2. Cambia el entorno a **Preview** y la rama a `dev`.
3. Activa `conciliacion`, `soporte-escalado`, `resumen-semanal` y `subidas`. La última retoma los análisis de paquetes que fallaron y borra restos; sin ella, un análisis que falla solo se reintenta mientras la página sigue abierta.

Cuando termines, dile al agente qué puntos has hecho para marcarlos en [pendientes.md](../pendientes.md), que es donde se mira el estado de cada uno.
