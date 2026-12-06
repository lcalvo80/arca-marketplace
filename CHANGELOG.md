# Changelog

Todos los cambios relevantes se documentan aquí. Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y versiones [SemVer](https://semver.org/lang/es/).

## [Sin publicar]

### Añadido

- ADR 0003: costes mínimos (planes gratuitos, sin GitHub Pro, Stripe más adelante).
- `branch-guard.yml`: aviso en rojo si llega a `main` o `dev` un commit que no viene de un PR.

- Fase 0: base del proyecto con Next.js 16 (App Router), TypeScript estricto, Tailwind CSS 4 y pnpm.
- Calidad: ESLint, Prettier, Vitest con cobertura mínima del 70 % en `src/lib/`, Playwright + axe y Lighthouse CI.
- CI/CD en GitHub Actions: `ci.yml`, `e2e.yml`, `db-migrate.yml`, `release.yml` y `codeql.yml`; Dependabot.
- Endpoint `/api/health` para el smoke test de cada despliegue.
- Documentación: README, CONTRIBUTING, entornos, ADR 0001 (stack) y 0002 (Stripe frente a Shopify), runbook de rollback.
