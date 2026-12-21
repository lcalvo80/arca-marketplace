# Glivik

**Artefactos de IA, listos para usar.** Marketplace donde los creadores publican artefactos hechos con IA (apps, dashboards, herramientas y plantillas) y los compradores los descubren, prueban, compran y descargan.

> Glivik no está afiliada ni respaldada por Anthropic. Claude es una marca de Anthropic.

- Documento de desarrollo: [especificación de lanzamiento V2.0](docs/producto/especificacion-lanzamiento-v2.md). Sustituye a [docs/SPEC.md](docs/SPEC.md) desde el 8/12/2026 ([ADR 0008](docs/decisiones/0008-especificacion-v2.md))
- Entornos, ramas y despliegues: [docs/entornos.md](docs/entornos.md)
- Decisiones de arquitectura (ADR): [docs/decisiones/](docs/decisiones/) — incluida la de [costes mínimos](docs/decisiones/0003-costes-minimos.md)
- Runbooks de operación: [docs/runbooks/](docs/runbooks/)
- Pendientes del proyecto: [docs/pendientes.md](docs/pendientes.md)
- Cómo contribuir: [CONTRIBUTING.md](CONTRIBUTING.md)

## Arrancar en local en 5 pasos

1. **Requisitos:** Node 22 (`nvm use`) y pnpm 10 (`corepack enable`).
2. **Instalar:** `pnpm install`
3. **Variables:** `cp .env.example .env.local` y rellena los valores (pídelos al responsable; nunca se suben al repositorio).
4. **Arrancar:** `pnpm dev` y abre <http://localhost:3000>.
5. **Comprobar:** `pnpm lint && pnpm typecheck && pnpm test && pnpm build`.

## Scripts

| Comando                             | Qué hace                                                                       |
| ----------------------------------- | ------------------------------------------------------------------------------ |
| `pnpm dev`                          | Servidor de desarrollo                                                         |
| `pnpm build` / `pnpm start`         | Compilación y servidor de producción                                           |
| `pnpm lint`                         | ESLint                                                                         |
| `pnpm format` / `pnpm format:check` | Prettier (escribe / comprueba)                                                 |
| `pnpm typecheck`                    | Genera los tipos de rutas de Next.js y ejecuta TypeScript                      |
| `pnpm test`                         | Vitest con cobertura (mínimo 70 % en `src/lib/`)                               |
| `pnpm test:e2e`                     | Playwright + axe. Sin `BASE_URL` levanta `pnpm start` (haz antes `pnpm build`) |
| `pnpm brand:assets`                 | Regenera logos, PNG, favicon e iconos de app                                   |
| `pnpm db:test`                      | Prueba migraciones, seed y reglas RLS en un Postgres local (`DATABASE_URL`)    |
| `pnpm db:types`                     | Regenera los tipos de la base de datos desde Supabase (`SUPABASE_PROJECT_ID`)  |

## Stack

Next.js (App Router) + TypeScript estricto · Tailwind CSS · Supabase (Postgres, Auth, Storage, RLS) · Stripe Connect · Resend · Upstash · PostHog · Sentry · Vercel + GitHub Actions. Motivos en [ADR 0001](docs/decisiones/0001-stack-tecnico.md).

## Estado

**A 17/12/2026, todo está en la rama `dev`, no en producción.**

- **`dev`:** PR #1–#66 fusionados y CI en verde. Están el catálogo piloto con cinco demos ([demos/](demos/README.md)), el catálogo, la ficha, la subida y revisión de paquetes, la compra con Stripe Connect, la biblioteca, el soporte, las disputas, la contabilidad y la web en español (`/es`, por defecto) e inglés (`/en`). La web de pruebas es la dirección de Vercel de la rama `dev`.
- **`main` y glivik.com:** `main` solo tiene el commit inicial y glivik.com sirve el esqueleto antiguo. Se publica solo con la orden «publica en producción».
- **Qué falta y quién lo hace:** [docs/pendientes.md](docs/pendientes.md). Lista de salida a producción: [docs/checklist-produccion.md](docs/checklist-produccion.md). Seguridad: [docs/revision-seguridad-2026-12.md](docs/revision-seguridad-2026-12.md).
- **Más documentación:** arquitectura en [docs/arquitectura.md](docs/arquitectura.md), operación diaria en [docs/operaciones.md](docs/operaciones.md), marca en `/brand` y [brand-kit/README.md](brand-kit/README.md), idiomas en [ADR 0006](docs/decisiones/0006-idiomas.md). Cambios en [CHANGELOG.md](CHANGELOG.md).
