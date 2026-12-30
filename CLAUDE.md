# Glivik · Instrucciones para agentes

@AGENTS.md

- Documento de desarrollo: `docs/producto/especificacion-lanzamiento-v2.md` (V2.0, manda sobre `docs/SPEC.md`; ver ADR 0008). Plan y brechas por requisito: `docs/pendientes.md`. Cita el ID del requisito (CAT-04, PKG-02…) en ramas, commits y PR.
- Documentación, commits y textos en español. El responsable no es programador: explica en lenguaje sencillo y cierra cada tarea con un resumen ejecutivo de 5 líneas como máximo.
- Flujo obligatorio: rama desde `dev` → PR a `dev` → CI en verde → squash merge → borrar rama. Ver `CONTRIBUTING.md`.
- **Nunca** fusiones en `main` ni abras el PR `dev → main` sin la orden expresa «publica en producción».
- Nunca escribas secretos en el código ni en commits; pídelos y van a variables de entorno.
- Antes de dar algo por terminado: `pnpm lint`, `pnpm format:check`, `pnpm typecheck`, `pnpm test`, `pnpm build`.
- Next.js 16 con `cacheComponents`: lee `node_modules/next/dist/docs/` antes de escribir código de Next (p. ej. `middleware` ahora es `proxy`).
- Importes siempre en céntimos (enteros). Comisiones en puntos básicos (`src/lib/fees.ts`).
- El HTML de los creadores es código no confiable. La ficha no lo ejecuta (SEC-02): solo imágenes y vídeo. La vista previa aislada del ADR 0004 queda apagada salvo `LIVE_PREVIEW_ENABLED=1` tras un análisis de amenazas aprobado.
- Las decisiones D01–D07 de la V2.0 son del responsable. Las ya tomadas están en `docs/decisiones/0009-decisiones-responsable.md`; las que siguen abiertas no se programan como resueltas y van detrás de interruptores.

## Flujo de trabajo Glivik

### Resumen del proyecto y stack

Glivik es un marketplace donde los creadores publican artefactos hechos con IA y los compradores los descubren, compran y descargan como paquete ZIP. No está afiliado a Anthropic. Detalle: `docs/vision-y-alcance.md` y `docs/arquitectura.md`.

- **Web:** Next.js 16 (App Router), React 19, TypeScript estricto, Tailwind CSS 4, next-intl (`/es` y `/en`).
- **Datos y sesión:** Supabase (Postgres, Auth, Storage, RLS). Migraciones en `supabase/migrations/`.
- **Pagos y servicios:** Stripe Connect, Resend, Upstash Redis, Sentry, PostHog, Vercel y GitHub Actions.
- **Pruebas:** Vitest, Playwright con axe, Lighthouse CI y pruebas SQL en `supabase/tests/`.

### Instalar, ejecutar y probar

Requisitos: la versión de Node de `.nvmrc` y pnpm 10 (`corepack enable`).

| Paso                     | Comando                                                                       |
| ------------------------ | ----------------------------------------------------------------------------- |
| Instalar                 | `pnpm install`                                                                |
| Variables                | `cp .env.example .env.local` y rellenar los valores (los da el responsable)   |
| Ejecutar en local        | `pnpm dev` → <http://localhost:3000>                                          |
| Comprobar antes de un PR | `pnpm lint && pnpm format:check && pnpm typecheck && pnpm test && pnpm build` |
| Pruebas de navegador     | `pnpm build` y después `pnpm test:e2e`                                        |
| Pruebas de los demos     | `pnpm demos:test`                                                             |
| Pruebas de base de datos | `pnpm db:test` (necesita un Postgres local en `DATABASE_URL`)                 |

Pendiente de confirmar: qué variables de `.env.local` son imprescindibles para arrancar en local y cuáles son opcionales.

### Convenciones

- **Código:** Prettier con `prettier-plugin-tailwindcss`, ESLint, UTF-8, saltos de línea LF y 2 espacios (`.editorconfig`). Pruebas unitarias junto al archivo que prueban (`*.test.ts`), con un mínimo del 70 % de cobertura en `src/lib/`.
- **Commits:** Conventional Commits en español con el ID del requisito o la tarea, por ejemplo `fix(C47,C48): correos de compra`. Tipos: `feat`, `fix`, `chore`, `docs`, `test`, `refactor`.
- **Ramas y PR:** ver `CONTRIBUTING.md` y las reglas del principio de este archivo.

### Reglas de flujo

1. **Antes de implementar una funcionalidad**, comprueba si tiene especificación en `docs/funcionalidades/` y úsala. Si contradice la especificación V2.0, manda la V2.0: avisa al responsable.
2. **Cuando se tome una decisión técnica o de producto relevante**, añádela a `docs/decisiones.md` con fecha y motivo. Si necesita un documento propio, crea también su ADR en `docs/decisiones/` y enlázalo.
3. **Al terminar una tarea**, actualiza `docs/estado.md` y añade una entrada en `docs/novedades.md`. El detalle de cada tarea sigue en `docs/pendientes.md` y el de cada versión en `CHANGELOG.md`.
4. **No modifiques archivos de `docs/`** si no es parte de la tarea o sin avisar.
