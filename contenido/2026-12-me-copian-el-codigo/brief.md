# Brief · ¿Si vendo mi herramienta, me copian el código?

- **ID:** 2026-12-me-copian-el-codigo
- **Público:** creadores
- **Segmento:** C1
- **Etapa:** consideración
- **Pilar:** educación-confianza
- **Objetivo:** que un creador técnico que ya se plantea vender lo que hace con Claude resuelva su duda sobre el código y se apunte a la lista de espera de creadores (no darse de alta ni publicar)
- **Fase:** G0
- **Redes:** x, instagram
- **CTA:** «Avisadme»
- **Destino:** https://glivik.com/es/creators?utm_source=x&utm_medium=brand&utm_campaign=2026-12-me-copian-el-codigo · igual con utm_source=instagram · en la página, bloque «¿Aún no es el momento?»: campo «Tu email», opción «Vender» ya marcada y botón «Avisadme»
- **Destino publicado:** por confirmar
- **KPI:** visitas a /creators con utm_campaign=2026-12-me-copian-el-codigo (PostHog; es un mínimo, solo cuenta a quien acepta cookies de medición)
- **Demo:** no (no hay artefactos piloto todavía; se enseñan capturas de la web y del certificado de licencia con datos de ejemplo)
- **Idiomas:** es (la versión EN de X se prepara si el responsable la pide)
- **IA realista:** no
- **Estado:** En revisión

## Diagnóstico

- Fase G0: solo contenido educativo y lista de espera; la pieza no invita a darse de alta ni a publicar, y no habla de comisión, Fundadores ni D03 (supuesto prudente del responsable, pendiente de confirmar).
- D07 abierta (catálogo piloto antes de convocar) y sin artefactos piloto (C28 pendiente): no hay ficha real que enseñar; la prueba son capturas de `/creators`, de la biblioteca y del certificado de licencia con datos de ejemplo.
- CTA: «Apúntate como creador» no aparece en `/creators`. Propongo el texto exacto del destino: «En «¿Aún no es el momento?», deja tu email con «Vender» marcado y pulsa «Avisadme»». La CTA del brief es el botón, «Avisadme». Pendiente de confirmar.
- Destino por confirmar y, además, bloqueado: sin Supabase en producción (R2) el formulario responde «La lista de espera aún no está disponible.». No publicar hasta que `/creators` esté en glivik.com con la lista funcionando.
- Piezas anteriores: solo 2026-12-creadores-fundadores (rechazada): convocatoria, ángulo problema → solución, cuatro ideas a la vez. Aquí cambian el ángulo (pregunta frecuente), el pilar (educación-confianza) y la idea (una sola: qué se ve y qué no).
- Avisos para el responsable (no son parte de la pieza):
  - La demo HTML opcional del editor se guarda en un almacén público (`artifact-demos`, `public = true`). Con la vista previa apagada su URL no llega a la ficha, pero el archivo es público.
  - El certificado de licencia que cita la pieza es un borrador pendiente del abogado (R6). Si cambia su texto, hay que cambiar el Hilo 4 y la lámina 4.
  - En móvil, el bloque «Empieza hoy» con «Empieza a vender» aparece antes que la lista de espera «¿Aún no es el momento?». Quien llega desde la pieza tiene que bajar para encontrar «Avisadme».
  - La tarjeta de `/creators` se titula «Capturas y vídeo, sin riesgos». «Sin riesgos» promete más de lo que la web puede cumplir (quien compra tiene el archivo). La pieza no lo repite; conviene revisar ese título.
  - El editor del creador dice de la demo opcional: «ayuda mucho a vender: la gente puede probarlo antes de comprar», pero la vista previa está apagada (SEC-02) y esa demo se guarda en un almacén público. Conviene revisar el texto o el almacén.
  - La tabla de CTA de la habilidad `estrategia-contenido` (§7) propone «Apúntate como creador», que no existe en el destino. Si se confirma el texto propuesto aquí, hay que corregir esa tabla.

## Estrategia

- Etapa elegida: consideración. La objeción «¿me copian el código?» solo aparece en quien ya conoce la idea de vender lo que hace y duda. Quien no sabe que puede vender (descubrimiento) aún no tiene esa pregunta.
- Redes: X (hilo) e Instagram (carrusel de preguntas), los formatos de consideración (estrategia §1). X es la red de los creadores técnicos (C1) y un hilo deja explicar el mecanismo paso a paso. El carrusel es útil de guardar. **Sin YouTube Short:** es un formato de descubrimiento de 20–35 s, la respuesta necesita tres pasos y no hay nada real que grabar todavía (sin artefactos piloto ni web en producción); sería una tarjeta de texto. Cuando haya piloto, encaja como capítulo «preguntas frecuentes» del tutorial largo.
- Insight (lo que el público siente): «Si subo mi herramienta a una tienda, cualquiera abre el HTML, se lo guarda y se acabó mi producto».
- Objeción que responde: «¿Si vendo mi herramienta, me copian el código?»
- Idea única (≤ 15 palabras): La ficha enseña capturas y vídeo; tu código solo lo descarga quien tiene licencia. (14 palabras)
- Ángulo: pregunta frecuente, contada con honestidad: qué se ve, dónde está el código y qué no se puede prometer (quien descarga tiene el archivo; lo que lo limita es la licencia). Para un público técnico, decir el límite da más confianza que negarlo.
- Prueba que se enseña (por orden de fuerza):
  1. Captura real de `/creators`, tarjeta «Tu ficha se presenta con capturas y vídeo. Tu código solo lo recibe quien tiene licencia.»
  2. Captura real de la biblioteca en un entorno de pruebas con datos de ejemplo: botón «Descargar» y enlace «Licencia (PDF)».
  3. Captura real de un certificado de licencia de **uso personal** generado en ese entorno con datos de ejemplo (comprador y artefacto ficticios), con la línea «No puedes revenderlo, compartirlo ni publicarlo, ni modificado ni tal cual.» resaltada.
  4. Dato con fuente: almacén privado y enlace que caduca a los 5 minutos (código).
- Si no se pueden hacer las capturas 2 y 3 (piden cuenta y una adquisición en un entorno de pruebas): se sustituyen por un diseño de marca con el texto literal del certificado, sin aparentar que es una captura, y se baja la nota de «Prueba» a 4 en la revisión.
- Encargo de imágenes (no generadas aquí): ver «Imagen o clip» en `x.md` y las láminas de `instagram.md`. Plantillas `/brand/social/x` (1200×675) y `/brand/social/portrait` (1080×1350); capturas en `capturas/` (git no las guarda), sin datos reales de nadie y con el rótulo «Datos de ejemplo» donde haya cuenta o certificado.

## Ganchos

| #   | Gancho                                                                          | Concreto | Su lenguaje | Tensión | Verdad | Total          |
| --- | ------------------------------------------------------------------------------- | -------- | ----------- | ------- | ------ | -------------- |
| 1   | «Si vendo la herramienta que hice con Claude, ¿me copian el código?»            | 3        | 3           | 3       | 3      | 12             |
| 2   | «Lo que ve quien entra en tu ficha: capturas y vídeo. Lo que no ve: tu código.» | 3        | 2           | 2       | 3      | 10             |
| 3   | «“Si lo vendo, me lo copian”. Esto es lo que pasa de verdad con tu código.»     | 2        | 3           | 3       | 3      | 11             |
| 4   | «Tu código se descarga con un enlace que caduca en 5 minutos.»                  | 3        | 2           | 2       | 3      | 10             |
| 5   | «Tu código no está en el escaparate.»                                           | 2        | 2           | 2       | 3      | 9              |
| 6   | «Nadie puede copiar tu código.»                                                 | 2        | 3           | 2       | 1      | 8 · descartado |

Elegido: 1 («Si vendo la herramienta que hice con Claude, ¿me copian el código?»): es la duda literal del público y se sostiene sola en el timeline. · De reserva para probar: 3 (fórmula de mito, con la misma tensión y otro arranque). El 6 se descarta por «Verdad» 1: quien descarga el paquete tiene el archivo.

## Fuentes de cada afirmación

| Afirmación                                                                                                                                                                                        | Fuente (`hechos.md`, archivo del código o documento y sección)                                                                                                                                                          |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tu ficha se presenta con capturas y vídeo; tu código solo lo recibe quien tiene licencia                                                                                                          | `hechos.md` «Lo que se recibe y la ayuda»; `messages/es.json` `creators.b2Text`                                                                                                                                         |
| El HTML de tu herramienta no se ejecuta en la ficha (⚠ mientras la vista previa en vivo siga apagada)                                                                                             | `hechos.md` «Quién ve el código del creador»; `src/components/marketplace/product-gallery.tsx`; `src/lib/catalog/queries.ts`; `src/lib/flags.ts`                                                                        |
| El paquete se guarda en un almacén privado                                                                                                                                                        | `hechos.md`; `supabase/migrations/20261207000300_storage.sql` (`artifact-files`, `public = false`)                                                                                                                      |
| Al pulsar «Descargar» se comprueba que esa persona lo tiene en su biblioteca                                                                                                                      | `hechos.md`; `supabase/migrations/20261207001000_biblioteca.sql` (`request_download`); `messages/es.json` `library.download`                                                                                            |
| El enlace de descarga caduca a los 5 minutos                                                                                                                                                      | `hechos.md`; `src/app/[locale]/library/actions.ts` (`createSignedUrl(…, 300)`)                                                                                                                                          |
| Quien descarga tiene tu código; ninguna web lo evita                                                                                                                                              | Consecuencia directa de que el paquete se descarga (`library/actions.ts`); no es una promesa de Glivik sino el límite que la pieza reconoce                                                                             |
| Cada comprador tiene un certificado de licencia                                                                                                                                                   | `hechos.md` («con certificado para cada comprador»); `messages/es.json` `creators.b4Text`, `library.license`; `src/lib/library/license-pdf.ts`                                                                          |
| Con uso personal, el certificado dice: «No puedes revenderlo, compartirlo ni publicarlo, ni modificado ni tal cual» (cita literal de la licencia personal; la comercial dice otra cosa)           | `hechos.md` ⚠; `src/lib/library/license-pdf.ts` (`LICENSE_TERMS.personal`); borrador legal pendiente del abogado (R6)                                                                                                   |
| Tú eliges si ofreces licencia personal o comercial                                                                                                                                                | `hechos.md`; `messages/es.json` `dashboardPricing.personal`, `personalText`, `commercial`, `commercialText`; `supabase/migrations/20261207000100_esquema_inicial.sql` (`license_type`, por defecto `personal`)          |
| Licencia personal o comercial                                                                                                                                                                     | `hechos.md`; ADR 0009 (D04); `messages/es.json` `creators.b4Text`                                                                                                                                                       |
| El equipo de moderación puede abrir el paquete, por ejemplo antes de publicarlo y en cada versión nueva; fuera del equipo, solo lo descarga quien lo tiene en su biblioteca (respuesta preparada) | `hechos.md`; `supabase/migrations/20261213000100_roles_internos.sql` (`has_staff('moderator')`); `supabase/migrations/20261207000600_creador_moderacion.sql` (`is_admin()`); `messages/es.json` `dashboardVersion.lead` |
| Un producto que copia el tuyo en Glivik se puede denunciar; lo revisa una persona (respuesta preparada)                                                                                           | `hechos.md`; `messages/es.json` `report.lead`                                                                                                                                                                           |
| Aún no hemos abierto; «Te avisamos cuando abramos al público»                                                                                                                                     | `hechos.md` (fase G0); `messages/es.json` `creators.notYetText`                                                                                                                                                         |
| CTA: «¿Aún no es el momento?», «Tu email», «Vender» marcado, «Avisadme»                                                                                                                           | `hechos.md` «Lista de espera»; `src/app/[locale]/creators/page.tsx` (`WaitlistForm defaultRole="creator"`); `messages/es.json` `waitlist.form`                                                                          |
| Glivik no está afiliada ni respaldada por Anthropic                                                                                                                                               | Habilidad `voz-glivik` («Límites»); `messages/es.json` `site.disclaimer`                                                                                                                                                |

## Medición

- KPI principal: visitas a `/creators` con `utm_campaign=2026-12-me-copian-el-codigo`, por red (PostHog; mínimo, por el consentimiento de cookies). Para comparar redes se usa la **tasa de clics por impresión**: clics al enlace ÷ impresiones, con las estadísticas de cada red (en X, del hilo completo; en Instagram, del carrusel más la visita al perfil), no las visitas en bruto.
- KPI de diagnóstico: altas en la lista de espera con «Vender» y ese UTM (tabla `waitlist`, campo `utm`, siempre se guarda); guardados del carrusel; respuestas del hilo con dudas nuevas.
- Hipótesis: si respondemos la duda del código con el mecanismo concreto (qué se ve, dónde está el código, enlace de 5 minutos) y reconocemos lo que no se puede prometer, entonces la tasa de clics por impresión del hilo de X supera a la del carrusel de Instagram, porque los creadores técnicos confían más en un detalle comprobable que en una promesa y X es su red.
- Regla de decisión a 7 días:
  - Hay visitas pero ninguna alta con el UTM → revisar el destino (que el bloque «¿Aún no es el momento?» se vea en móvil sin bajar demasiado) antes de tocar el texto.
  - Impresiones con una tasa de clics por impresión baja frente a la otra red → repetir con el gancho de reserva (3) en otra fecha.
  - Respuestas con dudas nuevas (comisión, derechos, soporte) → cada una es una pieza de pregunta frecuente distinta, no un añadido a esta.
  - Anotar en la memoria del agente qué red y qué gancho funcionaron frente a la hipótesis.

## Autoevaluación

| Criterio         | Nota (1–5) | Por qué                                                                                                                                                                                                                                                                                                                                              |
| ---------------- | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Claridad         | 5          | Una sola idea (qué se ve y qué no) en el primer post y en la portada; sin la línea de la versión publicada en Claude, el hilo ya no abre una segunda idea.                                                                                                                                                                                           |
| Gancho           | 5          | La pregunta literal del público, concreta (su herramienta, su código) y cerrada con fuente en la propia pieza.                                                                                                                                                                                                                                       |
| Relevancia       | 5          | Responde a la objeción de C1 del banco de §2 y al insight de «me lo quedo sin producto».                                                                                                                                                                                                                                                             |
| Prueba           | 4          | Capturas reales de la web, la biblioteca y el certificado con datos de ejemplo; no hay grabación ni ficha piloto todavía. Dos capturas piden entorno de pruebas.                                                                                                                                                                                     |
| CTA              | 4          | Una sola, «Avisadme», igual que el botón del destino y propia de G0; queda pendiente confirmar el texto y que la lista funcione en producción (R2).                                                                                                                                                                                                  |
| Nativo de la red | 5          | X: hilo de 5 posts con primera línea autónoma, pregunta para conversar y enlace en la respuesta. Instagram: carrusel de 5 láminas para guardar, ≤ 25 palabras.                                                                                                                                                                                       |
| Veracidad        | 4          | Corregida tras la revisión: el certificado se cita con las palabras exactas de la licencia personal, la respuesta sobre moderación dice que puede abrir cualquier paquete y sale la línea de la versión publicada en Claude. Cada frase con cifra, paso o condición está en `hechos.md`. Queda en 4 porque el certificado es un borrador legal (R6). |

Comprobación de hechos hecha el 2026-12-10 y repetida el 2026-12-11 tras la revisión: «5 minutos» (`createSignedUrl(…, 300)`), «almacén privado» (`artifact-files`, `public = false`), «Descargar» y «Licencia (PDF)» (`messages/es.json` `library`), términos del certificado de uso personal (`LICENSE_TERMS.personal`), elección de licencia (`dashboardPricing`), acceso de moderación a los paquetes (`has_staff('moderator')`, `is_admin()`), revisión de cada versión (`dashboardVersion.lead`), textos del bloque de la lista de espera (`creators.notYet`, `waitlist.form`).

## Resultados (los rellena el responsable)

| Red | Enlace del post | Fecha | 48 h | 7 días | KPI principal | Notas |
| --- | --------------- | ----- | ---- | ------ | ------------- | ----- |
