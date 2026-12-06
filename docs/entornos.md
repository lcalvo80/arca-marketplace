# Entornos, ramas y despliegues

## Resumen

| Entorno           | Rama               | URL                                                      | Base de datos        | Stripe          |
| ----------------- | ------------------ | -------------------------------------------------------- | -------------------- | --------------- |
| **Production**    | `main`             | Dominio principal (pendiente; de momento `*.vercel.app`) | Supabase `arca-prod` | Claves **live** |
| **Dev / Staging** | `dev`              | Dominio fijo asignado a la rama `dev`                    | Supabase `arca-dev`  | Claves **test** |
| **Preview**       | `feat/*` (cada PR) | URL automática del PR                                    | Supabase `arca-dev`  | Claves **test** |

## GitHub

### Protección de ramas (rulesets)

- **`main`**: sin push directo, sin force-push ni borrado; solo por PR; checks `quality` y `security` en verde; 1 aprobación; historial lineal (squash).
  - Como el PR `dev → main` lo abre la misma cuenta que lo aprueba y GitHub no deja aprobar un PR propio, el ruleset permite al **administrador del repositorio** fusionar ese PR saltándose la aprobación (_bypass_ solo mediante PR). La regla práctica: solo se fusiona en `main` con la orden expresa del responsable.
- **`dev`**: sin push directo ni force-push ni borrado; solo por PR; checks `quality` y `security` en verde.

### Secretos y variables de GitHub Actions

| Nombre                            | Tipo     | Dónde                                 | Para qué                                        |
| --------------------------------- | -------- | ------------------------------------- | ----------------------------------------------- |
| `VERCEL_AUTOMATION_BYPASS_SECRET` | Secret   | Repositorio                           | E2E y Lighthouse contra despliegues protegidos  |
| `SUPABASE_ACCESS_TOKEN`           | Secret   | Entornos `development` y `production` | CLI de Supabase en `db-migrate.yml`             |
| `SUPABASE_DB_PASSWORD`            | Secret   | Entornos `development` y `production` | Contraseña de la base de datos de cada proyecto |
| `SUPABASE_PROJECT_ID`             | Variable | Entornos `development` y `production` | `ref` del proyecto `arca-dev` / `arca-prod`     |

El entorno `production` exige **aprobación manual** (_required reviewers_) antes de aplicar migraciones.

## Vercel

1. Proyecto vinculado al repositorio, con **Production Branch = `main`**.
2. Dominio fijo para la rama `dev` (Settings → Domains → asignar a la rama `dev`).
3. Variables por entorno (ver `.env.example`): Production con Supabase `arca-prod` y Stripe live; Preview con `arca-dev` y Stripe test. Para la rama `dev`, variables específicas de rama cuando haga falta (p. ej. `NEXT_PUBLIC_SITE_URL`).
4. **Deployment Protection** (Vercel Authentication) activada en Preview (incluye `dev`).
5. **Protection Bypass for Automation** activado; su secreto se copia a GitHub como `VERCEL_AUTOMATION_BYPASS_SECRET`.
6. **Deployment Checks**: en Settings → Deployment Checks se marcan como obligatorios los checks `e2e` para que un despliegue de producción no se promocione si falla el smoke test.
7. Rollback: ver [runbooks/rollback.md](runbooks/rollback.md).

## Stripe

Dos endpoints de webhook, cada uno con su secreto (`STRIPE_WEBHOOK_SECRET`):

- Producción (modo live): `https://<dominio>/api/webhooks/stripe`
- Dev (modo test): `https://<dominio-dev>/api/webhooks/stripe`

En local se usa `stripe listen --forward-to localhost:3000/api/webhooks/stripe`.

## Smoke test

`GET /api/health` responde `{"status":"ok","commit":"…","env":"…"}`. Lo usan Playwright (`e2e/smoke.spec.ts`) y las comprobaciones de despliegue.
