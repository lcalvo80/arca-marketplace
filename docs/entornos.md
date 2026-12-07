# Entornos, ramas y despliegues

## Resumen

| Entorno           | Rama               | URL                                                      | Base de datos        | Stripe          |
| ----------------- | ------------------ | -------------------------------------------------------- | -------------------- | --------------- |
| **Production**    | `main`             | Dominio principal (pendiente; de momento `*.vercel.app`) | Supabase `arca-prod` | Claves **live** |
| **Dev / Staging** | `dev`              | Dominio fijo asignado a la rama `dev`                    | Supabase `arca-dev`  | Claves **test** |
| **Preview**       | `feat/*` (cada PR) | URL automática del PR                                    | Supabase `arca-dev`  | Claves **test** |

## GitHub

### Protección de ramas

GitHub Free no permite proteger ramas en repositorios privados y se ha decidido no pagar GitHub Pro ([ADR 0003](decisiones/0003-costes-minimos.md)). En su lugar:

- **Regla de trabajo:** nadie hace push directo a `main` ni a `dev`; todo entra por PR (ver `CONTRIBUTING.md`).
- **Detección:** `branch-guard.yml` pone el CI en rojo si llega a `main` o `dev` un commit que no viene de un PR fusionado.
- **Producción:** el PR `dev → main` solo lo fusiona el responsable.

Ajustes manuales del repositorio (Settings), gratuitos:

- _General_ → rama por defecto **`dev`**; permitir solo _squash merge_; borrar ramas automáticamente tras fusionar.
- _Code security_ → Dependabot alerts y security updates.
- _Environments_ → crear `development` y `production` (en repositorios privados gratuitos no hay _required reviewers_; la aprobación consiste en que el responsable fusione `dev → main`).

### Secretos y variables de GitHub Actions

| Nombre                            | Tipo     | Dónde                                 | Para qué                                        |
| --------------------------------- | -------- | ------------------------------------- | ----------------------------------------------- |
| `VERCEL_AUTOMATION_BYPASS_SECRET` | Secret   | Repositorio                           | E2E y Lighthouse contra despliegues protegidos  |
| `SUPABASE_ACCESS_TOKEN`           | Secret   | Entornos `development` y `production` | CLI de Supabase en `db-migrate.yml`             |
| `SUPABASE_DB_PASSWORD`            | Secret   | Entornos `development` y `production` | Contraseña de la base de datos de cada proyecto |
| `SUPABASE_PROJECT_ID`             | Variable | Entornos `development` y `production` | `ref` del proyecto `arca-dev` / `arca-prod`     |

Paso a paso para crearlos: [runbooks/supabase.md](runbooks/supabase.md).

## Vercel

1. Proyecto vinculado al repositorio, con **Production Branch = `main`**.
2. Dominio fijo para la rama `dev` (Settings → Domains → asignar a la rama `dev`).
3. Variables por entorno (ver `.env.example`): Production con Supabase `arca-prod` y Stripe live; Preview con `arca-dev` y Stripe test. Para la rama `dev`, variables específicas de rama cuando haga falta (p. ej. `NEXT_PUBLIC_SITE_URL`).
4. **Deployment Protection** (Vercel Authentication) activada en Preview (incluye `dev`).
5. **Protection Bypass for Automation** activado; su secreto se copia a GitHub como `VERCEL_AUTOMATION_BYPASS_SECRET`.
6. **Deployment Checks**: en Settings → Deployment Checks se marcan como obligatorios los checks `e2e` para que un despliegue de producción no se promocione si falla el smoke test.
7. Rollback: ver [runbooks/rollback.md](runbooks/rollback.md).

## Stripe

El código está listo y los pagos quedan apagados mientras no haya claves. Cómo activarlos: [runbooks/activar-stripe.md](runbooks/activar-stripe.md). Decisión sobre IVA y comisión: [ADR 0005](decisiones/0005-iva-y-comision.md).

En cada entorno, un webhook para los eventos de la cuenta (`STRIPE_WEBHOOK_SECRET`) y otro para los de Connect (`STRIPE_CONNECT_WEBHOOK_SECRET`), ambos a `https://<dominio>/api/webhooks/stripe`. Modo test en Preview y `dev`; live en producción.

En local se usa `stripe listen --forward-to localhost:3000/api/webhooks/stripe`.

## Smoke test

`GET /api/health` responde `{"status":"ok","commit":"…","env":"…"}`. Lo usan Playwright (`e2e/smoke.spec.ts`) y las comprobaciones de despliegue.
