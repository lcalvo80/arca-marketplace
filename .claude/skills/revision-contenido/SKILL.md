---
name: revision-contenido
description: Lista de comprobación completa para revisar una pieza de contenido de la marca Glivik antes de su aprobación. La usa el agente revisor-contenido.
user-invocable: false
---

# Revisión de una pieza de contenido

Marca cada punto como ✓ o ✗. Un solo ✗ de los bloques A–D, F o G significa **CAMBIOS**.

## A. Alcance

- [ ] El público es `creadores` o `consumidores` y la pieza le habla a ese público.
- [ ] Es contenido de la **marca Glivik**: no promociona a un creador ni un artefacto de un creador, no es un kit de promoción ni habla en nombre de un autor.
- [ ] Si enseña un artefacto, es un **artefacto piloto de Glivik** y no se nombra a ningún creador.
- [ ] Encaja con la fase actual (G0: nada que invite a comprar; ver `docs/pendientes.md`).

## B. Veracidad

- [ ] Cada cifra, plazo o condición tiene fuente en los documentos (comisión, Fundadores, licencias, soporte, devoluciones, compatibilidad).
- [ ] No se presenta como disponible algo que no lo está (compras, producción, idiomas, países).
- [ ] Nada inventado: ni testimonios, ni reseñas, ni número de usuarios, ni resultados.
- [ ] Las demos dicen «datos de ejemplo» y no enseñan datos personales.

## C. Legal y plataformas

- [ ] Aviso de independencia de Anthropic donde hay espacio (descripción de YouTube, bio, pie largo).
- [ ] Ni logos de Claude o Anthropic ni estética que parezca oficial.
- [ ] Sin promesas de ingresos, ahorro ni compatibilidad universal; sin «instalación automática».
- [ ] Venta solo en España y en euros: la versión en inglés no invita a comprar desde fuera.
- [ ] Si hay imagen, voz o vídeo realista hecho con IA, el brief lo marca para activar la etiqueta de IA (YouTube, Instagram; ley europea de IA, art. 50).
- [ ] Música, imágenes y tipografías con licencia comercial.

## D. Marca y calidad

- [ ] Tono de la habilidad `voz-glivik`: claro, directo, sin superlativos vacíos; glosario respetado.
- [ ] Jerarquía: problema → acción → resultado → qué recibes → **una** CTA.
- [ ] Gancho en la primera línea o los primeros 1–3 s.
- [ ] Español e inglés equivalentes (no traducción literal torpe).
- [ ] Colores y tipografía de la ADR 0010; `signal` nunca como texto sobre fondo claro.
- [ ] No repite casi igual otra pieza ya hecha (mira `contenido/`).

## E. Especificaciones por red (habilidades de cada red)

- [ ] **YouTube:** título ≤ 60 caracteres, descripción con enlace UTM arriba, capítulos desde 0:00, miniatura legible, subtítulos ES/EN.
- [ ] **X:** posts ≤ 280, post principal sin enlace, enlace en la primera respuesta, texto alternativo.
- [ ] **Instagram:** medidas correctas, portada centrada para el recorte 3:4, carrusel con la misma proporción, texto alternativo, enlace en la bio.
- [ ] Todos los enlaces a glivik.com con `utm_source=<red>&utm_medium=brand&utm_campaign=<ID>`.

El control automático (`scripts/contenido/validar.mjs`) ya se ejecutó al guardar cada archivo. El agente creador debe incluir su resultado («✓ contenido/<ID>») en la entrega: si no está, márcalo como problema.

## F. Eficacia de marketing (habilidad `estrategia-contenido`)

Un ✗ en F también significa **CAMBIOS**: una pieza verdadera pero que no va a mover a nadie no está lista.

- [ ] La etapa del embudo encaja con la fase y con el público (en G0, nada de conversión sin confirmación escrita del responsable).
- [ ] Hay un insight y una objeción, y la pieza responde a esa objeción.
- [ ] **Una sola idea:** se puede resumir en 15 palabras. Si mezcla proceso, comisión, oferta y país, son varias piezas.
- [ ] El gancho habla de quien lee (no de Glivik), es concreto y es cierto; en el brief hay al menos 5 variantes puntuadas.
- [ ] La prueba se enseña (grabación o captura) en vez de solo contarse; lo que dice la voz coincide con lo que se ve.
- [ ] La CTA es la misma en todas las redes y **coincide con el botón o formulario del destino** (compruébalo en `messages/es.json` o `messages/en.json` y en `src/app/[locale]/`).
- [ ] Cada red tiene su versión nativa (no el mismo texto pegado) y solo están las redes que sirven a la etapa.
- [ ] Hay KPI principal medible en la web, hipótesis y regla de decisión.
- [ ] La autoevaluación del brief existe, ningún criterio baja de 4 y tus notas no difieren en más de un punto (si difieren, explica por qué).

## G. Comprobación de hechos contra el código

Para cada afirmación sobre el producto (archivos, pasos, botones, plazos, condiciones), comprueba `.claude/skills/voz-glivik/hechos.md` y, si no está ahí o hay duda, el código con `Grep`. Una afirmación que el código contradice es un problema bloqueante, aunque un documento la apoye.
