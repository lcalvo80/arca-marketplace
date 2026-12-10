# Glivik

**Artefactos de IA, listos para usar.** Marketplace donde los creadores publican artefactos hechos con IA (apps, dashboards, herramientas y plantillas) y los compradores los descubren, prueban, compran y descargan.

> Glivik no está afiliada ni respaldada por Anthropic. Claude es una marca de Anthropic.

- Especificación completa y plan por fases: [docs/SPEC.md](docs/SPEC.md)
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

Fase 0 (repositorio y CI/CD) completada. Fase 1 (sistema de diseño y marca) completada: manual vivo en `/brand` y resumen en [brand-kit/README.md](brand-kit/README.md). Fase 2 en curso: modelo de datos en `supabase/` y login con Supabase Auth (configuración en [docs/runbooks/supabase.md](docs/runbooks/supabase.md)). Fase 8 (salida a producción) en curso: estado en [docs/checklist-produccion.md](docs/checklist-produccion.md); arquitectura en [docs/arquitectura.md](docs/arquitectura.md) y operación diaria en [docs/operaciones.md](docs/operaciones.md). La web está en español (`/es`, por defecto) e inglés (`/en`): cómo funciona y cómo añadir textos en [ADR 0006](docs/decisiones/0006-idiomas.md). Ver [CHANGELOG.md](CHANGELOG.md).
