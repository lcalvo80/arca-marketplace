# Brief · Convocatoria de Creadores Fundadores

- **ID:** 2026-12-creadores-fundadores
- **Público:** creadores
- **Objetivo:** solicitar publicar en Glivik como Creador Fundador (C1 creadores técnicos y C2 formadores que ya hacen herramientas con Claude)
- **Fase:** G0
- **Redes:** youtube, x, instagram
- **CTA:** Solicita publicar como Creador Fundador
- **Destino:** https://glivik.com/es/creators?utm_source=youtube&utm_medium=brand&utm_campaign=2026-12-creadores-fundadores · igual con utm_source=x y utm_source=instagram · versión EN de X: https://glivik.com/en/creators?utm_source=x&utm_medium=brand&utm_campaign=2026-12-creadores-fundadores
- **Demo:** no (sin artefactos piloto todavía; el vídeo enseña la web de Glivik con datos de ejemplo: página para creadores, alta de creador, plantilla del paquete y panel del creador)
- **Idiomas:** es, en (en solo en el post principal de X y su respuesta)
- **IA realista:** no
- **Estado:** Preparando (borrador: el revisor pidió cambios el 2026-12-10; ver docs/producto/agente-contenido.md §3.3)

## Problema y mensaje

- Problema cotidiano: has hecho una herramienta con Claude que te funciona, pero vive en una conversación y nadie más puede usarla.
- Acción en pantalla: descargar la plantilla del paquete, activar la cuenta de creador, subir el ZIP en el panel y ver la ficha (todo con datos de ejemplo).
- Resultado observable: un artefacto de ejemplo con ficha (capturas, vídeo, licencia) listo para revisión.
- Qué se recibe / qué se gana: un producto descargable (código, instrucciones y licencia) que otros reconstruyen en su cuenta de Claude; revisión antes de publicar; kit para anunciarlo; 0 % de comisión durante 90 días si estás entre los 50 primeros.
- Gancho (primera línea o primeros 3 s): «Has hecho una herramienta con Claude que te funciona. ¿Y si fuera un producto?»

## Fuentes de cada afirmación

| Afirmación                                                                                                                      | Fuente (documento y sección)                                                                                                                                                               |
| ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Mensaje central «Convierte tu herramienta en un producto y véndelo desde tus canales»                                           | `docs/producto/estrategia-marketing-comercial-v2.md` §04; habilidad `voz-glivik`                                                                                                           |
| Glivik es un marketplace independiente; aviso de independencia de Anthropic                                                     | `messages/es.json` `site.description` y `site.disclaimer`; manual §04 (R02); GTM-01                                                                                                        |
| Un artefacto se descarga como paquete con código, instrucciones y licencia y se reconstruye en la cuenta de Claude              | Manual §04 (jerarquía); `messages/es.json` `site.description`                                                                                                                              |
| Paquete: ZIP con `artifact.html`, `INSTALL.md`, `PROMPT.md`, `LICENSE.md` y `TESTS.md`; Glivik genera el manifiesto con huellas | Habilidad `voz-glivik` («Datos que sí se pueden usar»); `src/lib/package/template.ts` (PKG-06)                                                                                             |
| La plantilla del paquete se descarga sin cuenta                                                                                 | `src/lib/package/template.ts` (comentario PKG-06: `/plantilla-paquete.zip`); `messages/es.json` `dashboardEditor.package.template`                                                         |
| Alta: crear cuenta, aceptar el acuerdo del creador y subir el primer artefacto                                                  | `messages/es.json` `creators.startText`, `creatorOnboarding.*`; ruta `src/app/[locale]/onboarding/creador`                                                                                 |
| Tú pones el precio o lo ofreces gratis                                                                                          | `messages/es.json` `creators.b1Title`, `creators.b1Text`, `creatorOnboarding.point2`                                                                                                       |
| Revisión antes de publicar: seguridad y que haga lo que dice                                                                    | `messages/es.json` `creators.s2`, `creatorOnboarding.point3`                                                                                                                               |
| La ficha muestra capturas y vídeo; el código solo lo recibe quien tiene licencia                                                | `messages/es.json` `creators.b2Text`                                                                                                                                                       |
| Licencias personal y comercial                                                                                                  | ADR 0009 (D04); `messages/es.json` `creators.b4Text`                                                                                                                                       |
| Quien lo consigue recibe las versiones nuevas                                                                                   | ADR 0009 (D04 Actualizaciones); `messages/es.json` `creators.b3Text`                                                                                                                       |
| Kit para anunciarlo en redes                                                                                                    | `messages/es.json` `creators.s3`; ruta `/dashboard/promocion` (pendientes C16)                                                                                                             |
| Comisión del 20 % sobre el precio sin IVA                                                                                       | ADR 0009 (D04 Comisión); ADR 0005; migración `20261215000100_decisiones_responsable.sql`                                                                                                   |
| Sin cuotas ni permanencia                                                                                                       | `messages/es.json` `creators.feesText`                                                                                                                                                     |
| Glivik cobra, factura con IVA y paga al creador su parte                                                                        | ADR 0009 (D03 Quién vende)                                                                                                                                                                 |
| Creadores Fundadores: los 50 primeros al 0 % durante 90 días                                                                    | ADR 0009 («Lo que no cambia»); `supabase/migrations/20261207000100_esquema_inicial.sql` (valores por defecto 50 · 0 · 90)                                                                  |
| Los 90 días cuentan desde que se activa la cuenta de creador; la plaza se asigna al activarla                                   | `supabase/migrations/20261207000100_esquema_inicial.sql` (`creator_since`, `is_founding_creator`); `supabase/migrations/20261207000900_pagos.sql` (`creator_since + founding_period_days`) |
| Lanzamiento solo en España y en euros                                                                                           | ADR 0009 (D05 Territorio, Idiomas y moneda)                                                                                                                                                |
| Aún no se ha abierto la venta (fase G0)                                                                                         | Manual §02 (puertas G0–G3); `docs/pendientes.md` (producción pendiente, R2)                                                                                                                |
| Destino `/creators` existe con prefijo de idioma                                                                                | `src/app/[locale]/creators/page.tsx`                                                                                                                                                       |

## Resultados (los rellena el responsable)

| Red | Enlace del post | Fecha | 48 h | 7 días | Notas |
| --- | --------------- | ----- | ---- | ------ | ----- |
