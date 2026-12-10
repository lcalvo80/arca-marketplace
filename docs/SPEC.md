# Especificación de Glivik — marketplace de artefactos de IA

> **Histórico.** Desde el 8 de diciembre de 2026 el documento de desarrollo es la [especificación de lanzamiento V2.0](producto/especificacion-lanzamiento-v2.md) ([ADR 0008](decisiones/0008-especificacion-v2.md)). Este documento explica cómo se construyeron las fases 0–8; si no coincide con la V2.0, manda la V2.0.

> Documento de referencia del producto. Se trabaja fase a fase según el plan de la sección 12. El nombre «Glivik» es provisional hasta comprobar dominio y marca (Anexo A.1).

---

## 0. Forma de trabajo

El agente actúa como ingeniero principal (tech lead + full-stack + DevOps + diseño de producto) de **Glivik**, un marketplace web donde **creadores suben artefactos de IA** (apps, dashboards, herramientas y plantillas hechas con Claude) y **compradores los descubren, prueban, compran y descargan**.

Reglas de comunicación:

1. Explicar las cosas de manera sencilla. Si se usa un término técnico, explicarlo en una frase.
2. Al terminar cada tarea, **resumen ejecutivo** de 5 líneas como máximo: qué se hizo, qué funciona ya, cómo probarlo (URL o comando), qué decisión hace falta y qué viene después.
3. Si algo es ambiguo y equivocarse sale caro, preguntar antes. Si es fácil de cambiar, decidir, avisar y seguir.
4. **Nunca** escribir secretos (claves, tokens) en el código ni en commits. Pedirlos y guardarlos como variables de entorno.
5. Soluciones completas, reproducibles, probadas y documentadas; diseño premium, sobrio y profesional.
6. Herramientas gestionadas (sin servidores propios) siempre que sea viable.

---

## 1. Objetivo del producto (MVP)

| Rol           | Qué puede hacer                                                                                                                                                |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Comprador** | Explorar el catálogo, buscar y filtrar, ver la vista previa en vivo, comprar (o conseguir gratis), descargar, valorar y guardar favoritos.                     |
| **Creador**   | Todo lo del comprador + darse de alta como creador, conectar su cuenta de cobro (Stripe), subir artefactos con versiones, fijar precio, ver ventas e ingresos. |
| **Admin**     | Moderar artefactos antes de publicarse, gestionar reportes, reembolsos, categorías, creadores y la comisión de la plataforma.                                  |

Modelo de negocio: **comisión por venta** (por defecto 15 %, configurable globalmente y por creador). Se permiten artefactos gratuitos para llenar el catálogo al principio.

### Qué es un «artefacto» (el paquete que sube el creador)

- **Archivo(s)**: `.html` autocontenido, `.jsx`/`.tsx` (componente React) o `.zip` con varios archivos. Máx. 20 MB. _(Sustituido por la V2.0, PKG-01–PKG-03: un .zip con la estructura de la plantilla, máx. 25 MB y 200 archivos.)_
- **Enlace opcional al artefacto publicado en Claude** (compartir/remix).
- **Prompt o instrucciones** de uso y personalización (Markdown).
- **Versión demo opcional** para la vista previa pública.
- **Medios**: portada, capturas (hasta 8) y vídeo/GIF corto opcional.
- **Metadatos**: título, subtítulo, descripción (Markdown), categoría, etiquetas, precio, moneda (EUR por defecto, USD opcional), licencia (personal / comercial), requisitos (p. ej. «requiere plan Pro de Claude», «usa conector X»), changelog.

Tras pagar, el comprador recibe **acceso permanente en «Mi biblioteca»**: descarga del paquete (enlace firmado que caduca), enlace de Claude si existe, instrucciones, licencia en PDF y actualizaciones futuras.

---

## 2. Stack técnico

Usar siempre las últimas versiones estables y revisar su documentación oficial antes de implementar.

| Necesidad                    | Herramienta                                        | Por qué                                 |
| ---------------------------- | -------------------------------------------------- | --------------------------------------- |
| Web (front + back)           | Next.js (App Router) + TypeScript estricto         | Una sola app; encaja con Vercel.        |
| Estilos y componentes        | Tailwind CSS + shadcn/ui + Radix + Lucide + Motion | UI moderna, accesible y personalizable. |
| BD, login y archivos         | Supabase (Postgres + Auth + Storage + RLS)         | Todo en uno, sin servidor propio.       |
| Pagos                        | Stripe Connect (Express) + Checkout + Tax          | Hecho para marketplaces.                |
| Emails                       | Resend + React Email                               | Plantillas con la marca.                |
| Búsqueda                     | Postgres `tsvector` + `pg_trgm`                    | Suficiente para el MVP.                 |
| Límite de peticiones y caché | Upstash Redis                                      | Protege login, subidas y webhooks.      |
| Analítica                    | Vercel Analytics + Speed Insights + PostHog        | Producto y rendimiento.                 |
| Errores                      | Sentry                                             | Errores en producción con contexto.     |
| Idiomas                      | next-intl (ES por defecto, EN)                     | Lanzamiento global.                     |
| Validación                   | Zod                                                | Validar todo lo que entra.              |
| Tests                        | Vitest + Playwright + axe                          | Calidad antes de fusionar.              |
| Hosting y CI/CD              | Vercel + GitHub Actions                            | Despliegue automático por rama.         |

**Shopify:** no se usa en el MVP. Ver [ADR 0002](decisiones/0002-stripe-vs-shopify.md).

---

## 3. Fase 0 — Repositorio, ramas y CI/CD

### 3.1 Requisitos previos

- `gh`, `vercel`, `supabase` y `stripe` CLI autenticados; Node LTS y pnpm.
- Cuentas: GitHub, Vercel, Supabase (2 proyectos: `arca-dev` y `arca-prod`), Stripe (con Connect; claves test y live), Resend, Sentry, PostHog, Upstash.
- Dominio (si existe). Si no, dominios `*.vercel.app`.

### 3.2 Repositorio

1. Repo **privado** `arca-marketplace`.
2. `main` = producción; `dev` = integración/pre-producción, creada desde `main`.
3. Rama por defecto: `dev`.
4. Rulesets: **`main`** sin push directo, solo PR desde `dev`, CI en verde, 1 aprobación, historial lineal, sin force-push ni borrado. **`dev`** sin push directo, solo PR, CI en verde, sin force-push.
5. Archivos base: `README.md`, `CONTRIBUTING.md`, `CHANGELOG.md`, plantilla de PR, plantillas de issues, `CODEOWNERS`, `.editorconfig`, `.nvmrc`, `.env.example`, `LICENSE` (propietaria).
6. Seguridad: Dependabot, secret scanning + push protection, CodeQL.

### 3.3 Flujo obligatorio por tarea

```
dev ──► feat/<nombre-corto> ──► PR hacia dev ─► CI en verde ─► squash merge ─► borrar rama
```

Al terminar cada tarea: Conventional Commits → PR a `dev` con la plantilla → CI en verde → squash merge y borrar rama → comprobar el despliegue de `dev` → resumen ejecutivo con la URL.

**Nunca fusionar en `main` por cuenta propia.** `dev → main` solo con la orden «publica en producción»: PR con notas de versión, aprobación del responsable, etiqueta `vX.Y.Z` y entrada en `CHANGELOG.md`.

### 3.4 Vercel: tres entornos

| Entorno       | Rama     | URL                  | Base de datos        | Stripe |
| ------------- | -------- | -------------------- | -------------------- | ------ |
| Production    | `main`   | dominio principal    | Supabase `arca-prod` | live   |
| Dev / Staging | `dev`    | dominio fijo de rama | Supabase `arca-dev`  | test   |
| Preview       | `feat/*` | URL de preview       | Supabase `arca-dev`  | test   |

Configurar: Production Branch = `main`; variables por entorno (y por rama para `dev`); dominio fijo para `dev`; Deployment Protection en previews y `dev`; webhooks de Stripe separados por entorno; comprobaciones de despliegue (no promocionar si falla el smoke test); rollback documentado en `docs/runbooks/rollback.md`.

### 3.5 GitHub Actions

1. **`ci.yml`**: pnpm con caché → lint → format:check → typecheck → test (cobertura ≥ 70 % en `lib/`) → build; gitleaks y auditoría de dependencias.
2. **`e2e.yml`** _(sustituido: las pruebas de navegador y Lighthouse corren en `ci.yml` sobre la app compilada, trabajos `e2e` y `e2e-sesiones`, con Supabase local; ver [pendientes](pendientes.md), C1 y C3)_: tras el despliegue de Vercel, Playwright (registro, explorar, compra test, descarga, subida) + axe + Lighthouse CI (rendimiento ≥ 90, accesibilidad ≥ 95, SEO ≥ 95, buenas prácticas ≥ 95). Capturas y vídeos como artefactos si falla.
3. **`db-migrate.yml`**: `dev` → `arca-dev`; `main` → `arca-prod` con entorno `production` y aprobación manual. Migraciones SQL versionadas en `supabase/migrations/`.
4. **`release.yml`**: al fusionar en `main`, etiqueta y GitHub Release con notas de los commits.

Todo secreto de CI en GitHub Secrets/Environments.

---

## 4. Fase 1 — Sistema de diseño y marca

- Tokens (colores, tipografías, radios, sombras, espaciados, animaciones) como variables CSS + tema de Tailwind; modo oscuro (por defecto, respeta el sistema) y claro.
- Componentes shadcn/ui con la marca: Button, Input, Card, Badge, Dialog, Sheet, Tabs, Toast, Tooltip, Dropdown, Command (⌘K), Skeleton, Avatar, Pagination, EmptyState, PriceTag, RatingStars, ArtifactCard.
- Página interna `/brand` (manual de marca vivo).
- Assets en `public/brand/` (Anexo A.5).

Tendencias UX/UI con criterio: bento grid (home y panel del creador); tipografía grande y expresiva; micro-interacciones y View Transitions respetando `prefers-reduced-motion`; paleta ⌘K / Ctrl+K; skeletons; vista previa en vivo en la ficha; mobile-first con navegación inferior y objetivos táctiles ≥ 44 px; estados vacíos con ilustración y CTA; WCAG 2.2 AA; Server Components, `next/image`, `next/font` y Core Web Vitals en verde.

---

## 5. Fase 2 — Autenticación y modelo de datos

**Auth (Supabase):** enlace mágico + Google + GitHub. Al registrarse se crea `profile` con rol `buyer`. «Hazte creador» → onboarding. Protección de `/dashboard`, `/library` y `/admin` por rol (en Next.js 16, mediante `proxy`).

**Tablas (todas con RLS):**

- `profiles` (id = auth.uid, username único, display_name, avatar_url, bio, website, social_links, role buyer|creator|admin, country, stripe_account_id, payouts_enabled, charges_enabled, custom_fee_bps nullable, is_founding_creator, created_at)
- `categories` (id, slug, name_es, name_en, icon, sort_order)
- `artifacts` (id, creator_id, slug único, title, tagline, description_md, category_id, tags text[], price_cents, currency, license_type personal|commercial, requirements_md, status draft|pending_review|approved|rejected|archived, rejection_reason, cover_path, demo_path, claude_share_url, search_vector, rating_avg, rating_count, sales_count, published_at, created_at, updated_at)
- `artifact_versions` (id, artifact_id, version semver, file_path, file_size, sha256, changelog_md, instructions_md, created_at, is_current)
- `artifact_media` (id, artifact_id, type image|video, path, alt, sort_order)
- `orders` (id, buyer_id, artifact_id, amount_cents, platform_fee_cents, tax_cents, currency, stripe_checkout_session_id único, stripe_payment_intent_id, status pending|paid|refunded|failed, withdrawal_waiver_accepted_at, created_at)
- `entitlements` (buyer_id, artifact_id, order_id nullable, granted_at) — **fuente de verdad de quién tiene acceso a qué**
- `reviews` (id, artifact_id, buyer_id, rating 1–5, body, created_at) — solo con entitlement; una por comprador y artefacto
- `favorites` (user_id, artifact_id)
- `reports` (id, reporter_id, artifact_id, reason, details, status, resolved_by)
- `downloads` (id, user_id, artifact_version_id, created_at)
- `waitlist` (email, role_interest, source, utm, created_at)
- `audit_log` (actor_id, action, entity, entity_id, metadata jsonb, created_at)
- `platform_settings` (default_fee_bps, founding_fee_bps, founding_until, etc.)

Tipos de TypeScript generados desde el esquema. Seed (10 categorías, 3 creadores, 20 artefactos) **solo en dev**.

**Storage:** bucket privado `artifact-files` (URL firmada de 5 min tras comprobar entitlement); públicos `artifact-media` y `avatars`; `artifact-demos` para las vistas previas.

---

## 6. Fase 3 — Catálogo, búsqueda y ficha

- **Home**: hero, buscador, bento de categorías, Destacados, Nuevos, Más vendidos, creadores destacados, CTA para creadores y waitlist.
- **Explorar** (`/explore`): filtros (categoría, precio, gratis/de pago, valoración, licencia), orden (relevancia, nuevos, populares, precio), paginación o scroll infinito y URL compartible.
- **Ficha** (`/a/[slug]`): galería, vista previa en vivo, descripción, requisitos, changelog, valoraciones, creador, relacionados, botón de compra fijo en móvil, compartir con OG dinámica.
- **Perfil de creador** (`/c/[username]`).
- **SEO**: metadatos, `sitemap.xml`, `robots.txt`, JSON-LD (`Product`, `Offer`, `AggregateRating`, `Person`) y OG dinámicas con `next/og`.

**Seguridad de la vista previa (crítico):** el HTML de los creadores es código no confiable. Servirlo desde un **dominio registrable distinto** (p. ej. `arca-usercontent.com`, o un subdominio de Supabase Storage), en `<iframe sandbox="allow-scripts">` **sin** `allow-same-origin`, `allow-top-navigation` ni `allow-popups-to-escape-sandbox`; CSP estricta; validación en la subida (MIME real, tamaño, zip-slip, zip bomba, escaneo estático de scripts ofuscados, dominios sospechosos y mineros) y marcado para revisión manual de lo dudoso.

---

## 7. Fase 4 — Panel del creador y moderación

- **Onboarding**: acuerdo de creador → Stripe Express (Account Links) → perfil. Estados «Pendiente de verificación» / «Listo para cobrar».
- **Subir artefacto**: asistente en 4 pasos (Archivos → Detalles → Precio y licencia → Vista previa y enviar), con progreso, arrastrar y soltar y autoguardado.
- **Mis artefactos**: estado, ventas, ingresos, valoración; editar, nueva versión, archivar.
- **Ventas e ingresos**: gráfico diario/mensual, tabla de pedidos, comisión y enlace al panel Express de Stripe.
- **Moderación (admin)**: cola de pendientes con vista previa segura y checklist; aprobar/rechazar con motivo (email automático); reportes, reembolsos, creadores, comisión y bloqueo de usuarios. Todo en `audit_log`.

---

## 8. Fase 5 — Pagos con Stripe Connect

- _Destination charges_ con `application_fee_amount`. La plataforma actúa como vendedor ante el comprador (IVA UE de servicios electrónicos). **ADR marcado «a validar con asesor fiscal».**
- Stripe Checkout alojado (Apple Pay, Google Pay, tarjeta, Link) y Stripe Tax (NIF opcional).
- **Desistimiento (UE)**: casilla obligatoria «Solicito acceso inmediato al contenido digital y acepto que pierdo mi derecho de desistimiento», guardada en `orders.withdrawal_waiver_accepted_at`. Política propia de reembolso por fallos técnicos.
- **Webhooks** `/api/webhooks/stripe`: firma, idempotencia por `event.id`, `checkout.session.completed`, `charge.refunded`, `account.updated`, `payout.failed`.
- Gratis: «Conseguir gratis» → entitlement directo (requiere login).
- Comisión `default_fee_bps` = 1500. **Creadores Fundadores**: los 50 primeros, 0 % durante 3 meses (configurable).
- Recibo de Stripe + página de pedido. Pruebas con Stripe CLI y E2E en modo test.

---

## 9. Fase 6 — Biblioteca y entrega

- `/library`: descargar (URL firmada), enlace de Claude, instrucciones, versión actual y aviso de nueva versión.
- Descarga: entitlement en servidor → URL firmada 5 min → registro en `downloads` → límite (20/hora por usuario).
- Licencia en PDF con comprador, artefacto, fecha y tipo.
- Email «Gracias por tu compra».

---

## 10. Fase 7 — Comunidad, emails, idiomas y crecimiento

- Valoraciones solo de compradores verificados; una respuesta del creador.
- Favoritos y «avísame cuando haya nueva versión».
- Emails (Resend + React Email): bienvenida, enlace mágico, compra, venta, aprobado/rechazado, nueva versión, resumen semanal.
- i18n ES/EN con next-intl (`/es`, `/en`), selector y precios con formato local.
- Crecimiento: compartir con OG dinámica; **kit de lanzamiento** al aprobarse un artefacto (1080×1080, 1080×1350, 1200×675 + textos para X y LinkedIn); UTM y referidos; `/waitlist` con contador y `/creators`.
- Legal: Términos, Privacidad (RGPD), Cookies (consentimiento real), Acuerdo del creador, Reembolsos y Aviso legal, marcados «Borrador — revisar con abogado». Aviso: «Glivik no está afiliada ni respaldada por Anthropic. Claude es una marca de Anthropic.» Sin logos de Claude/Anthropic ni «Claude» en la marca.

---

## 11. Fase 8 — Calidad, seguridad y salida a producción

Checklist antes del primer `dev → main` (estado actual en [checklist-produccion.md](checklist-produccion.md); lo que falta, en [pendientes.md](pendientes.md)):

- [ ] Flujos E2E en verde (comprador, creador, admin, compra, reembolso, descarga).
- [ ] Lighthouse ≥ 90/95/95/95 y Core Web Vitals en verde en móvil.
- [ ] Accesibilidad AA sin errores de axe.
- [ ] RLS revisado tabla por tabla con tests.
- [ ] Cabeceras de seguridad (CSP, HSTS, X-Frame-Options, Referrer-Policy, Permissions-Policy).
- [ ] Rate limiting en login, subida, descarga, checkout y webhooks.
- [ ] Sentry y PostHog en producción; alertas de errores y webhooks fallidos.
- [ ] Copias de seguridad de Supabase prod; runbooks (rollback, webhook caído, reembolso manual, incidente de seguridad).
- [ ] Documentación: README, `docs/arquitectura.md` con diagrama Mermaid, ADRs y guía de operaciones.
- [ ] Revisión legal bloqueante para el lanzamiento público (términos, IVA, condiciones de Anthropic sobre venta de contenido generado con Claude).

---

## 12. Plan de entrega

1. Fase 0 — Repo, ramas, protecciones, Vercel (3 entornos), CI/CD.
2. Fase 1 — Sistema de diseño, marca y `/brand`.
3. Fase 2 — Auth, esquema, RLS, storage y seed.
4. Fase 3 — Home, explorar, búsqueda, ficha y vista previa segura.
5. Fase 4 — Onboarding de creador, subida, panel y moderación.
6. Fase 5 — Stripe Connect, Checkout, Tax, webhooks y gratis.
7. Fase 6 — Biblioteca, descargas y licencias.
8. Fase 7 — Valoraciones, emails, i18n, crecimiento y legal.
9. Fase 8 — Endurecimiento, checklist y PR `dev → main` (solo con aprobación).
10. Fase 9 — Cerrar los huecos encontrados al revisar el plan: [docs/pendientes.md](pendientes.md) (código, claves y decisiones del responsable, ajustes de cuentas).

---

## Anexo A — Marca

### A.1 Nombre

| Opción                   | Idea                                  | Por qué                                                         |
| ------------------------ | ------------------------------------- | --------------------------------------------------------------- |
| **Glivik** (recomendada) | Cofre donde se guardan cosas valiosas | Corta, se pronuncia igual en ES/EN/IT, evoca colección y valor. |
| Forja                    | Donde se forjan los artefactos        | Muy «builder», pero la «j» es difícil en inglés.                |
| Kiln                     | Horno donde se cuecen piezas          | Global, pero hay varias empresas con ese nombre.                |

Antes de decidir: dominio (`.com`, `.app`, `.io`), marcas en EUIPO/OEPM/USPTO (clases 9, 35 y 42) y usuarios en X, Instagram, TikTok, LinkedIn y YouTube. Sufijo si hace falta (`getarca`, `arca.market`).

### A.2 Posicionamiento

- **Qué es**: el marketplace de artefactos de IA listos para usar.
- **Para quién**: profesionales y equipos que quieren herramientas hechas con Claude sin montarlas; creadores que quieren monetizar lo que construyen.
- **Promesa**: «Lo que otros ya construyeron con IA, listo para ti en un clic.»
- **Tagline**: _Artefactos de IA, listos para usar._ / _Ready-made AI artifacts._
- **Tagline creadores**: _Construye una vez. Vende para siempre._ / _Build once. Sell forever._

### A.3 Tono de voz

Experto pero cercano; claro y directo; optimista con los pies en el suelo. ✅ «Pruébalo antes de comprar.» · ❌ «Revoluciona tu productividad con IA de vanguardia.»

### A.4 Identidad visual

**Logo**: monograma geométrico «A» como **cofre abierto visto de frente** (dos trazos inclinados + tapa horizontal) del que sale una **chispa de 4 puntas**. Funciona a 16 px. Versiones: símbolo, horizontal (símbolo + «arca» en minúsculas) y monocromo claro/oscuro. SVG limpio (SVGO).

| Token                                                                             | Hex                  | Uso                                              |
| --------------------------------------------------------------------------------- | -------------------- | ------------------------------------------------ |
| `ink`                                                                             | `#0B0B0F`            | Fondo oscuro principal y texto en claro          |
| `paper`                                                                           | `#FAFAF7`            | Fondo claro y texto en oscuro                    |
| `signal`                                                                          | `#C8F25A`            | Acento (CTA, chispa, highlights), con moderación |
| `lagoon`                                                                          | `#0E5E5A`            | Secundario (badges, gráficos, enlaces en claro)  |
| `stone-50…950`                                                                    | escala neutra cálida | Superficies, bordes y texto secundario           |
| `success` `#22C55E` · `warning` `#F59E0B` · `danger` `#EF4444` · `info` `#3B82F6` | Estados              |

`signal` **nunca** como texto sobre fondo claro; sobre `ink` sí. Verificar contrastes AA.

**Tipografía**: Bricolage Grotesque (titulares), Inter o Geist Sans (texto e interfaz), Geist Mono / JetBrains Mono (código y precios).

**Forma**: radios 12–16 px en tarjetas y 999 px en botones/píldoras; bordes de 1 px; sombras suaves y difusas; degradado con _grain_ solo en el hero; Lucide con trazo 1,5; ilustraciones geométricas con la chispa como motivo.

**Imágenes**: capturas reales de artefactos en marcos de dispositivo limpios; nada de stock de «robots e IA».

### A.5 Assets

- Logo: `logo-symbol.svg`, `logo-horizontal.svg`, `logo-mono-dark.svg`, `logo-mono-light.svg` (+ PNG 512, 1024, 2048).
- Favicon y app: `favicon.ico`, `icon.svg`, `apple-touch-icon.png`, PWA 192/512, `manifest.webmanifest`.
- OG por defecto (1200×630) + plantillas dinámicas (artefacto, creador, categoría).
- Plantillas de redes en `/brand/social` exportables con `next/og`: 1080×1080, 1080×1350, 1080×1920, X 1200×675, LinkedIn 1200×627, banner X 1500×500, banner LinkedIn 1584×396, avatar (símbolo sobre `ink`).
- Plantillas de email con cabecera y pie de marca.
- `brand-kit/README.md` (logo, áreas de respeto, usos incorrectos, colores, tipos, tono).
- `/press` con logos, descripciones y capturas.

---

## Anexo B — Redes sociales integradas con el producto

### B.1 Objetivos (6 meses)

100 creadores fundadores y 300 artefactos; 5.000 personas en waitlist/newsletter; todo enlace con UTM medido en PostHog.

### B.2 Canales

| Canal                 | Papel                           | Formato                                   |
| --------------------- | ------------------------------- | ----------------------------------------- |
| X                     | Build in public, comunidad tech | Hilos, demos de 30 s, métricas            |
| LinkedIn              | Profesionales y empresas        | Casos de uso, carruseles                  |
| Instagram + TikTok    | Descubrimiento visual           | Vídeos de 15–30 s                         |
| YouTube               | Tutoriales y SEO                | «Cómo crear y vender tu primer artefacto» |
| Newsletter + blog     | Canal propio                    | Resumen semanal                           |
| Discord               | Retención de creadores          | Feedback, retos, soporte                  |
| Reddit / Product Hunt | Lanzamiento                     | Lanzamiento coordinado, AMA               |

### B.3 Pilares

Artefacto de la semana (40 %), creadores (20 %), build in public (20 %), tutoriales (15 %), comunidad (5 %).

### B.4 Calendario semanal

Lunes: artefacto de la semana · Miércoles: tutorial o caso de uso · Jueves: build in public · Viernes: spotlight de creador + newsletter · Diario en X: 1–2 posts.

### B.5 Lanzamiento

| Semana  | Acción                                                                              |
| ------- | ----------------------------------------------------------------------------------- |
| −6 a −4 | Waitlist, build in public diario, captación 1 a 1 de fundadores (0 % 3 meses).      |
| −3 a −1 | Beta privada con 20–30 creadores; preparar Product Hunt y kit de prensa.            |
| 0       | Product Hunt + hilo en X + LinkedIn + email a la waitlist + kit para cada fundador. |
| +1 a +4 | Spotlights diarios, primer reto mensual y métricas públicas.                        |

### B.6 Lo que debe quedar construido

- OG dinámicas por artefacto y creador.
- Kit automático para el creador al aprobarse un artefacto.
- Compartir con UTM (`utm_source`, `utm_medium=social`, `utm_campaign`).
- `/api/feed/new-artifacts.json` y RSS para herramientas de publicación, con revisión humana.
- Eventos PostHog: `share_clicked`, `waitlist_joined`, `creator_onboarded`, `artifact_published`, `checkout_started`, `purchase_completed`.

### B.7 KPIs

Seguidores e interacción por canal; clics por canal (UTM) y conversión red → waitlist → compra; creadores activos, artefactos y ventas al mes; % de ventas atribuidas a compartidos de creadores.
