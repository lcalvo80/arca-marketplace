---
name: youtube-glivik
description: Cómo preparar un vídeo de YouTube (tutorial 16:9 o Short vertical) de la marca Glivik, con guion, título, descripción, capítulos, miniatura y subtítulos. Úsala cuando la pieza vaya a YouTube.
---

# YouTube · Glivik

Rol del canal (manual §12): educación y prueba. El canal enseña qué es un artefacto, cómo se reconstruye en Claude y cómo se publica en Glivik.

## Formatos

| Formato  | Medidas                 | Duración                             | Uso                                        |
| -------- | ----------------------- | ------------------------------------ | ------------------------------------------ |
| Tutorial | 16:9, 1920×1080, 30 fps | ~3 min (manual §12)                  | Pieza maestra: explica y demuestra         |
| Short    | 9:16, 1080×1920         | 20–60 s (Shorts admiten hasta 3 min) | Recorte del tutorial con un solo resultado |

Música: solo con licencia comercial; en Shorts de más de 60 s la música con derechos tiene más riesgo de reclamación.

## Estructura del tutorial

**Consumidores:** gancho con la tarea (0–5 s) → resultado final en pantalla (5–15 s) → demo real con un artefacto piloto y datos de ejemplo → qué recibes (ZIP, instrucciones, licencia) → cómo se reconstruye en Claude → CTA (lista de espera o catálogo, según la fase).

**Creadores:** gancho con la situación del creador → resultado (una herramienta convertida en paquete y ficha, con datos de ejemplo) antes de los 15 s → **una** idea desarrollada (cómo se prepara el paquete, o qué recibe el creador, o la comisión: no todas) → respuesta a su objeción principal → CTA de la fase (habilidad `estrategia-contenido`, §7).

## Retención

- Promesa en los 5 primeros segundos y resultado visible antes de los 15 s. Si hay abandono antes del resultado, adelántalo (manual §12).
- Cambio visual cada 20–30 s (plano nuevo, zoom, rótulo) y nada de introducciones de marca largas.
- Di solo lo que se ve: si la voz dice «sin cuenta», la imagen no puede estar dentro del panel.
- El Short sale de un tramo que se entienda solo, con su propio gancho y su contexto (por ejemplo, «aún no se vende»).

## Títulos

Escribe tres variantes, de 60 caracteres como máximo, con distinto enfoque:

1. **Búsqueda:** lo que alguien escribiría en YouTube («Cómo vender una herramienta hecha con Claude»).
2. **Resultado:** el resultado delante («De chat a producto: tu herramienta de Claude con licencia»).
3. **Curiosidad honesta:** una pregunta o un contraste que el vídeo responde.

La miniatura no repite el título: lo completa (3–5 palabras y el resultado visible).

Cada bloque lleva texto en pantalla de 5–9 palabras. Cursor visible. Nada de notificaciones, correos ni datos personales en pantalla.

## Qué escribes en `youtube.md`

Parte de `contenido/_plantillas/youtube.md`:

1. **Guion con tiempos** (tabla: tiempo · imagen · voz · texto en pantalla). Calcula unas 150 palabras por minuto de voz.
2. **Título:** tres variantes de 60 caracteres como máximo, con el resultado delante. Sin mayúsculas gritonas ni clickbait.
3. **Descripción:** dos primeras líneas con el beneficio y el enlace con UTM (`utm_source=youtube`); después, qué se ve, **capítulos** (`0:00 …`; el primero en 0:00, al menos tres, de 10 s o más), enlaces y el aviso de independencia. Indica «datos de ejemplo» si hay demo.
4. **Miniatura:** encargo para Canva o `/brand/social/og` (1280×720 en YouTube): 3–5 palabras grandes, el resultado visible, fondo `ink` y acento `signal`. Sin el logo de Claude.
5. **Short derivado:** qué tramo se recorta y su texto de gancho.
6. **Subtítulos:** `subtitulos-es.srt` y `subtitulos-en.srt` cuando haya vídeo. Para la versión inglesa del audio, propón subir una pista en inglés (audio en varios idiomas) en vez de abrir otro canal.
7. **Contenido con IA:** marca en el brief si hay imagen o voz realista hecha con IA, para activar «contenido alterado o sintético» al subirlo.

## Evitar

Vídeos casi idénticos en serie (YouTube penaliza el contenido repetitivo o masivo), promesas de ingresos, el logo de Claude o Anthropic, presentar como disponible lo que aún no lo está.
