# ADR 0006 — Idiomas: español e inglés con next-intl

- **Estado:** Aceptada
- **Fecha:** 2026-12-07
- **Decidido por:** agente, dentro del encargo de la Fase 7 (i18n ES/EN)

## Contexto

La especificación pide la web en español (por defecto) e inglés, con URL `/es` y `/en`, un selector de idioma y precios con el formato de cada idioma. Next.js 16 con `cacheComponents` obliga a que el idioma salga de la URL (no de cookies leídas en cada página) para que las páginas sigan siendo estáticas.

## Decisión

1. **Todas las páginas cuelgan de `src/app/[locale]/`**. El layout raíz está ahí y genera `/es` y `/en` en el build.
2. **El proxy (`src/proxy.ts`) pone el idioma** a las URL que no lo llevan: redirige (307) según la cookie `glivik_locale` (antes `arca_locale`) (la del selector) o, si no hay, el idioma del navegador; si no encaja ninguno, español. Así siguen funcionando los enlaces antiguos, los de los correos y las redirecciones internas sin prefijo.
3. **Fuera de `[locale]`** quedan las rutas que no son páginas: `/api`, `/auth/callback`, `/preview`, `/brand/social`, `robots.txt`, `sitemap.xml`, el manifiesto y los iconos.
4. **Textos en `messages/es.json` y `messages/en.json`**, con las mismas claves. Un test (`src/lib/i18n/messages.test.ts`) comprueba que las claves, las variables (`{name}`) y las etiquetas (`<strong>`) coinciden en los dos idiomas, y TypeScript avisa si se usa una clave que no existe.
5. **Precios y fechas** con `Intl`: `es` se formatea como `es-ES` y `en` como `en-GB` (euros: «9,00 €» y «€9.00»). Stripe Checkout se abre en el idioma de la página y vuelve a la misma.
6. **SEO**: cada página declara su URL canónica y sus versiones en otros idiomas (`hreflang`, con `x-default` en español); el sitemap lista las dos.

## Alcance de esta primera versión

Traducido al inglés: todo lo que ve un visitante o un comprador (portada, catálogo, ficha, perfil de creador, compra, biblioteca, pedidos, favoritos, login, `/creators`, `/waitlist`, `/press`, cabecera, pie, menús, avisos de cookies y errores).

Sigue solo en español, de momento:

- Alta de creador (`/onboarding/creador`): resume el acuerdo del creador, así que espera a la revisión legal (R6). Y el panel de administración.
- Manual de marca (`/brand`).
- Textos legales: en `/en` muestran el aviso «This legal text is only available in Spanish». Traducirlos requiere revisión legal.

## Correos (C9)

Cada correo sale en el idioma de la cuenta de quien lo recibe (`profiles.locale`). `email_locales(emails[])`, solo para el servicio, da el idioma de una lista de correos; quien no tiene cuenta lo recibe en español. Los textos están en `src/emails/copy.ts` (el inglés tiene el mismo tipo que el español, así que no puede faltar ninguno) y los enlaces en inglés llevan `/en`. Un envío a varias personas sale en un lote por idioma, cada uno con su clave de idempotencia. El enlace de acceso de Supabase sigue en español.

## Panel del creador (C9)

`/dashboard` y todas sus páginas (artefactos, versiones, kit, ventas, cobros, promoción) siguen el idioma de la URL. Los textos que se generan fuera de la interfaz se traducen por código:

- Errores de los formularios (`src/lib/creator/schemas.ts`): el esquema devuelve un código («titleMin», «maxChars:80») y `creatorErrorText` lo traduce con el espacio `creatorErrors`.
- Avisos del análisis de archivos (`Finding`): se generan y guardan en español con un `code` único y, si hace falta, `params`. En inglés `FindingsList` los muestra por su código; en español, el texto guardado tal cual.
- Los textos para redes (`launchTexts`, `profileTexts`) aceptan `locale`.

## Cómo añadir o cambiar un texto

1. Añade la clave en `messages/es.json` y la misma clave en `messages/en.json`.
2. Úsala con `useTranslations("namespace")` (componentes síncronos) o `await getTranslations("namespace")` (componentes `async`, acciones de servidor).
3. Para enlaces internos usa `Link` de `@/i18n/navigation`, que añade el idioma solo.
4. `pnpm test` avisa si falta la clave en un idioma o si las variables no coinciden.

## Consecuencias

- Una URL nueva debe crearse dentro de `src/app/[locale]/`; si no es una página (API, imagen, descarga externa), se añade a la lista de `isLocalizedPath` en `src/lib/i18n/locale.ts`.
- Añadir otro idioma es: añadirlo a `LOCALES`, crear su `messages/xx.json` y su formato en `intlLocale`.
