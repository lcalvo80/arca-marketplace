# Contenido de marca de Glivik

Piezas para YouTube, X e Instagram que atraen **creadores** y **consumidores** a Glivik. Las prepara el agente `contenido-glivik`, las revisa el agente `revisor-contenido` y las aprueba y publica a mano el responsable. Guía completa: [docs/producto/agente-contenido.md](../docs/producto/agente-contenido.md).

Solo contenido de la marca y la plataforma. Lo que promociona a un creador o un artefacto concreto (kit, enlaces, posts del autor) está en el panel del creador, en `/dashboard/promocion`.

## Cómo pedir una pieza

En Claude Code, dentro de este repositorio:

> Con el agente contenido-glivik, prepara para X e Instagram la convocatoria de Creadores Fundadores. Después, revísala con revisor-contenido.

## Una carpeta por pieza

````
contenido/
├─ _plantillas/            brief.md, youtube.md, x.md, instagram.md
└─ AAAA-MM-tema-corto/
   ├─ brief.md             diagnóstico, estrategia, ganchos, CTA, destino, fuentes, KPI, autoevaluación, resultados
   ├─ youtube.md           guion, títulos, descripción, capítulos, miniatura
   ├─ x.md                 posts en bloques ```text
   ├─ instagram.md         Reel, carrusel, pie, texto alternativo
   ├─ subtitulos-es.srt    si hay vídeo
   ├─ subtitulos-en.srt    si hay vídeo
   ├─ capturas/  master/  exports/   vídeos e imágenes pesados: git no los guarda
````

**Ojo: el repositorio es público.** Lo que se guarda aquí se puede leer antes de publicarlo. No pongas datos personales, claves ni nada confidencial.

## Control automático

Al guardar un archivo de una pieza, Claude Code ejecuta `scripts/contenido/validar.mjs` y avisa si algo falla:

- posts de X de más de 280 caracteres, o post principal con enlace;
- enlaces a glivik.com sin `utm_source`, `utm_medium=brand` y `utm_campaign`;
- frases prohibidas (oficial de Claude, ingresos garantizados, compatible con todo…);
- falta del aviso de independencia o de los capítulos en YouTube;
- falta del texto alternativo en Instagram;
- falta de «datos de ejemplo» en piezas con demo;
- brief incompleto o con un público que no sea `creadores` o `consumidores`;
- brief sin estrategia: segmento, etapa, pilar, KPI, 5 ganchos puntuados y fuentes; y, desde «En revisión», sin autoevaluación o con alguna nota por debajo de 4;
- una red que no usa la CTA del brief;
- hashtags con marcas ajenas (`#ClaudeAI`, `#Anthropic`);
- vídeo maestro sin subtítulos en español e inglés.

A mano: `node scripts/contenido/validar.mjs` (todas las piezas) o `node scripts/contenido/validar.mjs contenido/<ID>`.
