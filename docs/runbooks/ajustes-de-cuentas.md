# Ajustes de cuentas (A1–A5)

Cinco ajustes de GitHub, Vercel y Stripe que solo puede hacer el responsable. Unos 15 minutos en total. Decisión en la [ADR 0009](../decisiones/0009-decisiones-responsable.md).

## A1 · GitHub: la rama por defecto pasa a ser `dev`

Para qué: los PR se abren contra `dev` sin tener que elegirlo cada vez.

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

Cuando termines, dile al agente qué puntos has hecho para marcarlos en `docs/pendientes.md`.
