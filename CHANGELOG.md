# Changelog

Todos los cambios relevantes se documentan aquí. Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y versiones [SemVer](https://semver.org/lang/es/).

## [Sin publicar]

### Añadido

- Fase 1: sistema de diseño y marca.
  - Tokens (color, tipografía, radios, sombras, movimiento) en `globals.css` y `src/lib/brand.ts`, con modo oscuro por defecto y claro según el sistema; tests de contraste WCAG AA.
  - Logo (cofre «A» con chispa) en SVG y PNG, favicon, iconos de app, manifiesto PWA e imagen OG por defecto, generados con `pnpm brand:assets`.
  - Componentes shadcn/ui (Radix) con la marca y componentes propios: `ArtifactCard`, `PriceTag`, `RatingStars`, `EmptyState`, `Logo`, cambio de tema y paleta de comandos ⌘K.
  - Páginas `/brand` (manual de marca vivo), `/press` (kit de prensa) y plantillas de redes en `/brand/social/<formato>`.
  - `brand-kit/README.md`.
  - E2E: axe en modo claro y oscuro, errores de JavaScript, manifiesto, iconos, plantillas sociales y ⌘K.
- ADR 0003: costes mínimos (planes gratuitos, sin GitHub Pro, Stripe más adelante).
- `branch-guard.yml`: aviso en rojo si llega a `main` o `dev` un commit que no viene de un PR.

- Fase 0: base del proyecto con Next.js 16 (App Router), TypeScript estricto, Tailwind CSS 4 y pnpm.
- Calidad: ESLint, Prettier, Vitest con cobertura mínima del 70 % en `src/lib/`, Playwright + axe y Lighthouse CI.
- CI/CD en GitHub Actions: `ci.yml`, `e2e.yml`, `db-migrate.yml`, `release.yml` y `codeql.yml`; Dependabot.
- Endpoint `/api/health` para el smoke test de cada despliegue.
- Documentación: README, CONTRIBUTING, entornos, ADR 0001 (stack) y 0002 (Stripe frente a Shopify), runbook de rollback.
