# ADR 0001 — Stack técnico

- **Estado:** Aceptada
- **Fecha:** 2026-12-06

## Contexto

Glivik es un marketplace con tres roles (comprador, creador y admin), pagos repartidos entre la plataforma y los creadores, archivos privados y contenido de terceros no confiable. Lo mantiene un equipo muy pequeño y se prefiere no gestionar servidores.

## Decisión

| Necesidad                       | Herramienta                                                      |
| ------------------------------- | ---------------------------------------------------------------- |
| Web (front y back)              | Next.js 16 (App Router, `cacheComponents`) + TypeScript estricto |
| Estilos y componentes           | Tailwind CSS 4 + shadcn/ui + Radix + Lucide + Motion             |
| Base de datos, login y archivos | Supabase (Postgres + Auth + Storage + RLS)                       |
| Pagos                           | Stripe Connect (Express) + Checkout + Tax                        |
| Emails                          | Resend + React Email                                             |
| Búsqueda                        | Texto completo de Postgres (`tsvector`) + `pg_trgm`              |
| Límite de peticiones            | Upstash Redis                                                    |
| Analítica y errores             | Vercel Analytics + Speed Insights, PostHog, Sentry               |
| Idiomas                         | next-intl (ES por defecto, EN)                                   |
| Validación                      | Zod                                                              |
| Pruebas                         | Vitest, Playwright, axe, Lighthouse CI                           |
| Hosting y CI/CD                 | Vercel + GitHub Actions                                          |
| Gestor de paquetes              | pnpm                                                             |

## Consecuencias

- Todo es gestionado: no hay servidores propios que parchear.
- Dependemos de varios proveedores; cada uno necesita cuenta, claves por entorno y su documentación en `docs/entornos.md`.
- Next.js 16 introduce cambios respecto a versiones anteriores (p. ej. `middleware` pasa a `proxy`); hay que consultar la documentación incluida en `node_modules/next/dist/docs/`.
