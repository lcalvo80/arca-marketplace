---
name: produccion-video
description: Cómo producir vídeo profesional de la marca Glivik sin coste - grabación real de pantalla con Playwright, montaje con Remotion y acabado con ffmpeg - para YouTube, Shorts, Reels y X. Úsala cuando una pieza necesite vídeo.
---

# Producción de vídeo · Glivik

Principio: **demos reales con datos de ejemplo**, nunca vídeo inventado (manual §10). Las grabaciones se pueden repetir cuando cambie la versión.

## 1. Grabación real (Playwright, ya instalado en el proyecto)

- Graba la web de Glivik (catálogo, ficha, biblioteca, alta de creador) en el entorno de pruebas o en local (`pnpm dev`), y los **artefactos piloto de Glivik** con datos sintéticos.
- Escribe el recorrido como un script en `contenido/<ID>/capturas/recorrido.mjs` (fuera del código de la app). Usa `browser.newContext({ recordVideo: { dir, size: { width: 1920, height: 1080 } }, viewport: { width: 1920, height: 1080 } })`; repite con 1080×1920 para vertical si la composición lo pide.
- Ritmo humano: pausas de 600–1200 ms entre acciones, `page.mouse.move` con pasos para que el cursor se vea.
- Nada de sesiones reales, correos, datos personales ni paneles de admin en pantalla.

## 2. Montaje (Remotion)

Remotion monta vídeo con código React y sirve una misma composición en 16:9 y 9:16. Tiene habilidades oficiales para agentes (`remotion-dev/skills`).

- Vive en su propio proyecto, `contenido/_video/`, **fuera de la app** (no añade dependencias a la web ni al build). Créalo la primera vez con el responsable y comprueba antes que su licencia sigue siendo gratuita para nuestro caso.
- Plantillas de la marca: entrada de 1–2 s con el logo, rótulos (Inter, `paper` sobre `ink`, acento `signal`), subtítulos quemados, zoom suave sobre el cursor, pantalla final con una CTA y el aviso «datos de ejemplo».
- Composiciones: `Tutorial169` (1920×1080) y `Vertical916` (1080×1920).

## 3. Acabado (ffmpeg)

- Volumen uniforme: `ffmpeg -i in.mp4 -af loudnorm=I=-14:TP=-1.5:LRA=11 -c:v copy out.mp4`.
- Exportación H.264 + AAC, 30 fps; vertical 1080×1920; tutorial 1920×1080.
- Subtítulos: `subtitulos-es.srt` y `subtitulos-en.srt` en la carpeta de la pieza (texto revisado, no automático sin revisar).

## 4. Voz

Mejor la voz del responsable, grabada con el guion. Si se usa voz sintética, anótalo en el brief: hay que declararla al subir.

## 5. Gráficos fijos

Plantillas de `/brand/social/<formato>?title=…&subtitle=…&eyebrow=…` (og, square, portrait, story, x) o Canva con la marca de Glivik. Canva puede generar vídeo con IA, pero gasta el cupo de IA y produce imagen realista que hay que etiquetar: solo para recursos secundarios y con permiso del responsable.

## Dónde va cada cosa

```
contenido/<ID>/
├─ capturas/        grabaciones en bruto (no se suben a git)
├─ master/          video-169.mp4, video-916.mp4 (no se suben a git)
├─ exports/         versiones por red (no se suben a git)
├─ subtitulos-es.srt
└─ subtitulos-en.srt
```

Los vídeos se guardan fuera del repositorio (el repositorio es público). Comparte con el responsable la ruta local o súbelos donde él indique.
