# ADR 0004 — Vista previa aislada sin dominio propio

- **Estado:** Aceptada (provisional hasta tener dominio)
- **Fecha:** 2026-12-07
- **Decidido por:** agente, dentro del encargo de la Fase 3

## Contexto

La especificación pide que el HTML de los creadores, que es código no confiable, se sirva desde un dominio registrable distinto del de Glivik y dentro de `<iframe sandbox="allow-scripts">`. Glivik aún no tiene dominio (ADR 0003), así que hoy no hay un segundo dominio registrable que usar.

## Decisión

Mientras no haya dominio, la demo se sirve desde la ruta `/preview/<slug>` del propio Glivik con varias capas de aislamiento que no dependen del dominio:

1. **Origen opaco obligatorio.** La respuesta lleva la cabecera `Content-Security-Policy: sandbox allow-scripts`. El navegador trata el documento como de origen único aunque alguien abra la URL directamente, fuera del iframe. No puede leer cookies, `localStorage` ni las páginas de Glivik.
2. **Iframe** con `sandbox="allow-scripts"`, sin `allow-same-origin`, con `allow=""` y `referrerPolicy="no-referrer"`.
3. **CSP estricta**, tanto en la cabecera como en una `<meta>` al principio del documento:
   - Sin conexiones salientes (`connect-src 'none'`).
   - Sin formularios, `<base>`, objetos, workers ni marcos anidados.
   - Scripts, estilos, fuentes e imágenes solo por HTTPS o incrustados.
4. **`frame-ancestors 'self'`**: solo Glivik puede incrustar la demo.
5. **Sin sesión.** El `proxy` no se ejecuta en `/preview/`, así que la respuesta no envía ni renueva cookies.
6. **Origen controlado.** Solo se descargan demos del bucket `artifact-demos` del proyecto de Supabase, sin seguir redirecciones, con un límite de 5 MB y 8 s.

## Riesgo que queda

Un navegador sin soporte de `sandbox` en la CSP mostraría la demo con el origen de Glivik si se abriera directamente. Todos los navegadores actuales la soportan, y las cookies de sesión son `HttpOnly`, así que el riesgo es bajo, pero existe.

## Cuándo revisar esta decisión

En cuanto haya dominio, se servirá la demo desde un dominio registrable aparte (por ejemplo `arca-usercontent.com`) y se mantendrán todas las capas de arriba. Es **bloqueante para la Fase 8**.
