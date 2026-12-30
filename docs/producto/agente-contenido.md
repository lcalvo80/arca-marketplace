# Agente de contenido de Glivik

YouTube, X e Instagram · Investigación y configuración del 10 de diciembre de 2026

> **Estado:** implementado en `.claude/agents/`, `.claude/skills/`, `.claude/settings.json`, `scripts/contenido/` y `contenido/`. Cómo usarlo: [contenido/README.md](../../contenido/README.md).

> Fuentes: el plan del proyecto (rama `dev` de `arca-marketplace`: manual de marketing V2, especificación V2.0 GTM-01–06, ADR 0003, 0009 y 0010, `pendientes.md`), la documentación oficial de Claude Code y fuentes públicas sobre las redes. Las cifras de las redes vienen de blogs del sector salvo donde se indica «oficial»: revísalas antes de fijarlas como norma.

## 1. Conclusión en una frase

Un **equipo pequeño dentro del repositorio** en lugar de un único agente:

- un agente que **crea**;
- un agente que **revisa** sin poder escribir;
- **seis habilidades** (una de voz de marca, una por red, una de producción de vídeo y una de revisión);
- **un control automático** que comprueba cada archivo al guardarlo;
- **Canva** para el diseño y **vídeo hecho con código** (Remotion) a partir de grabaciones reales de los artefactos.

Tú apruebas y publicas a mano.

### Alcance (decidido el 10/12/2026)

El agente **solo crea contenido de Glivik como marca y plataforma**, para atraer tráfico de dos públicos:

| Público                                                           | Qué busca el contenido                                    | Ejemplos de piezas                                                                                                                                              |
| ----------------------------------------------------------------- | --------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Creadores** (C1 técnicos, C2 formadores)                        | Que conozcan Glivik y soliciten publicar                  | Por qué vender en Glivik, cómo funciona la publicación y la revisión, comisión y programa de Creadores Fundadores, cómo preparar un buen paquete, convocatorias |
| **Consumidores** (B1 operaciones, B2 analistas, B3 productividad) | Que visiten el catálogo y se apunten a la lista de espera | Qué es un artefacto, cómo se instala en Claude, tareas que se resuelven con uno, colecciones y categorías, novedades de la plataforma                           |

**Fuera del alcance:**

- El **kit de promoción de cada producto** (manual, secciones 15 y 16: enlaces del creador, imágenes, textos y vídeos para su perfil).
- Los **posts en nombre de un autor** («Es mi producto a la venta») y el co-marketing con un creador concreto.
- Las **campañas de venta de un artefacto concreto** de un creador.

Esas piezas las sigue cubriendo la página Promoción del panel del creador (`/dashboard/promocion`).

Cuando una pieza necesite enseñar cómo se ve un artefacto, usa **los artefactos piloto de Glivik** (los que prepara el responsable, D07) como ejemplo de lo que hay en la plataforma. Nunca hace promoción de un creador concreto.

## 2. Por qué esta forma y no otra

| Opción                                                                 | Calidad                                                                                           | Coste                                                                                                     | Riesgo                               | Veredicto                   |
| ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- | ------------------------------------ | --------------------------- |
| Un solo prompt largo                                                   | Baja: lo carga todo siempre y se mezclan las reglas de las tres redes                             | 0 €                                                                                                       | Medio                                | No                          |
| **Agente creador + agente revisor + habilidades + control automático** | **Alta**: cada red con sus reglas, revisión con contexto limpio y comprobaciones que no se saltan | **0 € de herramientas**                                                                                   | Bajo                                 | **Sí**                      |
| Agente que publica solo por API                                        | Igual que la anterior                                                                             | X cobra cada publicación (0,015 $, o 0,20 $ si lleva enlace); Instagram y YouTube piden registrar una app | Alto: un error se publica sin filtro | Más adelante, si hace falta |

Motivos, según la documentación de Claude Code:

- **Habilidades.** Cargan solo lo que la tarea necesita: el texto de la habilidad de YouTube no ocupa sitio cuando escribes para X. Se guardan en `.claude/skills/<nombre>/SKILL.md`. La guía oficial pide menos de 500 líneas por habilidad y llevar el material de consulta a archivos aparte.
- **Agente.** Tiene su propio contexto, su lista de herramientas, su modelo y su nivel de razonamiento (`effort`), y puede tener **memoria de proyecto** (`memory: project`). Así aprende qué ganchos y formatos funcionaron.
- **Revisor separado y de solo lectura.** Cumple la regla del manual: «una segunda persona comprueba las afirmaciones, los permisos, la compatibilidad, el precio, el enlace y la versión». No puede «arreglar» lo que revisa, solo señalarlo.
- **Control automático (hook).** Comprueba en cada guardado lo que es mecánico: largo del texto, aviso de independencia, frases prohibidas y enlaces con UTM. No depende de que el modelo se acuerde.

## 3. Arquitectura

```
.claude/
├─ agents/
│  ├─ contenido-glivik.md          crea: guion, textos, diseños y vídeo
│  └─ revisor-contenido.md         revisa: solo lectura, devuelve aprobado o cambios
├─ skills/
│  ├─ voz-glivik/                  voz, glosario ES/EN, mensajes centrales, frases prohibidas, avisos
│  │  ├─ SKILL.md
│  │  ├─ hechos.md                 hechos del producto comprobados contra el código, con su fuente
│  │  ├─ glosario.md
│  │  └─ ejemplos-aprobados.md     se llena con piezas aprobadas por ti
│  ├─ estrategia-contenido/        embudo, insight y objeción, idea única, ángulos, ganchos, CTA por fase, KPI, autoevaluación
│  │  ├─ SKILL.md
│  │  └─ ganchos.md                fórmulas de gancho y ejemplos buenos y malos
│  ├─ youtube-glivik/              tutorial 16:9 + Shorts; título, descripción, capítulos, miniatura, SRT
│  ├─ x-glivik/                    post, hilo, vídeo nativo; enlace en respuesta
│  ├─ instagram-glivik/            Reel, carrusel, portada 3:4, alt text, pie
│  ├─ produccion-video/            grabación con Playwright → Remotion → ffmpeg
│  └─ revision-contenido/          lista de comprobación completa, con «solo contenido de marca» (la usa el revisor)
├─ agent-memory/contenido-glivik/MEMORY.md   aprendizajes (qué gancho funcionó, resultado a 7 días)
└─ settings.json                   control automático al guardar en contenido/
scripts/contenido/reglas.mjs       reglas mecánicas (con pruebas en src/lib/contenido/)
scripts/contenido/validar.mjs      control automático y comprobación a mano
contenido/_plantillas/             brief, youtube, x, instagram
contenido/<ID>/                    una carpeta por pieza maestra (estructura del manual, sección 10)
```

### 3.1 Agentes

| Archivo                               | Modelo y razonamiento                     | Herramientas                                                 | Habilidades precargadas                                                |
| ------------------------------------- | ----------------------------------------- | ------------------------------------------------------------ | ---------------------------------------------------------------------- |
| `.claude/agents/contenido-glivik.md`  | `opus`, `effort: high`, `memory: project` | Todas las de la sesión (así llega a Canva si está conectado) | `voz-glivik`, `estrategia-contenido`; carga las de cada red al usarlas |
| `.claude/agents/revisor-contenido.md` | `opus`, `effort: high`                    | Solo `Read`, `Glob`, `Grep`                                  | `voz-glivik`, `estrategia-contenido`, `revision-contenido`             |

Por qué cada ajuste:

- `opus` con `effort: high`: la escritura persuasiva y los guiones son donde más se nota la calidad.
- `memory: project`: guarda en `.claude/agent-memory/contenido-glivik/MEMORY.md` lo aprendido (ganchos, formatos y resultados a 7 días) y lo lee al empezar.
- El creador no tiene lista cerrada de herramientas porque la documentación no deja claro si un agente hereda los conectores (como Canva) cuando se restringen. El alcance lo marcan sus instrucciones y el revisor.
- Un agente no puede lanzar otro: el revisor lo lanza la conversación principal cuando el creador termina.

### 3.2 Control automático: `.claude/settings.json`

Un hook `PostToolUse` sobre `Write|Edit` que ejecuta `scripts/contenido/validar.mjs --hook`. Solo actúa si el archivo está en una pieza de `contenido/`; las reglas están en `scripts/contenido/reglas.mjs` y sus pruebas en `src/lib/contenido/reglas.test.ts`. Comprueba:

- largo del texto de X (280 caracteres en una cuenta gratuita);
- aviso de independencia de Anthropic;
- frases prohibidas: promesas de ingresos, «oficial», «compatible con todo»;
- «datos de ejemplo» en las piezas con demo;
- enlace con `utm_source`, `utm_medium` y `utm_campaign`;
- subtítulos `.srt` en español e inglés en cada vídeo;
- texto alternativo en cada imagen;
- brief estratégico: segmento, etapa, pilar y KPI; al menos 5 ganchos puntuados; tabla de fuentes; y, desde «En revisión», autoevaluación con todas las notas de 4 o más;
- la misma CTA del brief en cada red;
- hashtags sin marcas ajenas (`#ClaudeAI`, `#Anthropic`).

Si algo falla, el agente lo ve en el momento y lo corrige.

### 3.3 Segunda versión: del «qué decir» al «por qué funcionaría» (10/12/2026)

La primera pieza (`2026-12-creadores-fundadores`) cumplía las normas de formato y de marca, pero el revisor la devolvió con 8 problemas. El análisis de marketing encontró cinco causas de fondo, y cada una tiene ahora una pieza en el agente:

| Causa                                                                                                                                                 | Qué se ha cambiado                                                                                                                                                                                        |
| ----------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Etapa equivocada:** un tutorial de alta para un público que aún no conoce la categoría, y en G0                                                     | Diagnóstico obligatorio (fase, decisiones abiertas, destino publicado) y tabla de etapa del embudo por fase en `estrategia-contenido`                                                                     |
| **Sin insight ni objeción:** explicaba el proceso en lugar de responder a la duda del creador («¿qué comisión y qué derechos? ¿me copian el código?») | Banco de insights y objeciones por segmento (manual §03) y campos obligatorios en el brief                                                                                                                |
| **Demasiadas ideas por pieza:** proceso, comisión, Fundadores y país a la vez; el gancho hablaba de Glivik y no de quien lee                          | Idea única en 15 palabras, 5 ganchos puntuados (concreto, su lenguaje, tensión, verdad) y `ganchos.md` con ejemplos buenos y malos                                                                        |
| **Datos que el código contradice:** 7 archivos y no 5, CTA que no existe en la web, plazo de Fundador que empieza al activar la cuenta                | `hechos.md` con la fuente en el código de cada dato; tabla de CTA por fase con el texto real de los botones; comprobación de hechos en el creador y en el revisor (bloque G)                              |
| **Sin medición ni listón de calidad:** sin KPI, hipótesis ni nota mínima                                                                              | KPI medido en la web (los UTM ya se guardan en la lista de espera y en el alta), hipótesis, regla de decisión y autoevaluación con nota mínima de 4; el revisor añade el bloque F (eficacia de marketing) |

Además, cada red tiene reglas nativas nuevas: primera línea que se sostiene sola y pregunta final en X; carrusel pensado para guardados y con 25 palabras por lámina como máximo en Instagram; y tres tipos de título (búsqueda, resultado y curiosidad) más reglas de retención en YouTube.

## 4. Qué exige cada red y qué produce el agente

### YouTube

| Formato              | Especificación                                                                                                                                                                                                                                                                                         | Fuente                                                                                                                                                        |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tutorial (principal) | 16:9, 1920×1080, unos 3 minutos según el manual (sección 12). Para consumidores: problema → demo real con un artefacto piloto → qué recibes → instalación → CTA al catálogo o a la lista de espera. Para creadores: qué es Glivik → cómo se publica → comisión y Fundadores → CTA «Solicitar publicar» | Manual                                                                                                                                                        |
| Shorts               | Vertical o cuadrado, **hasta 3 minutos**; 9:16 y 1080×1920 recomendado. Pasados los 60 s, la música con derechos tiene más riesgo de reclamación                                                                                                                                                       | [Oficial](https://support.google.com/youtube/answer/15424877?hl=en) + blogs                                                                                   |
| Inglés               | **Pistas de audio en varios idiomas** o doblaje automático de YouTube, en vez de un segundo canal                                                                                                                                                                                                      | [Oficial](https://support.google.com/youtube/answer/15569972)                                                                                                 |
| IA                   | Hay que declarar el contenido **realista** generado o muy alterado con IA. Desde mayo de 2026 YouTube lo detecta y lo etiqueta solo. La etiqueta no reduce el alcance; lo que penaliza la monetización es el contenido **masivo o repetitivo** («inauthentic content»)                                 | [Oficial](https://support.google.com/youtube/answer/14328491) · [Blog de YouTube](https://blog.youtube/news-and-events/improving-ai-labels-viewers-creators/) |

**Entrega por pieza:**

- guion con tiempos;
- título (tres variantes);
- descripción con capítulos, enlace UTM y avisos;
- encargo de miniatura (Canva);
- SRT en español e inglés;
- recortes para Shorts;
- casilla de IA marcada solo si hay contenido realista hecho con IA.

### X

| Tema    | Dato                                                                                                 | Fuente                                                                          |
| ------- | ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| Largo   | 280 caracteres gratis; 25.000 con Premium                                                            | Blogs                                                                           |
| Enlaces | Los posts con enlace de cuentas **sin Premium** tienen un alcance casi nulo desde marzo de 2025      | [Análisis de Buffer, 18,8 M de posts](https://buffer.com/resources/links-on-x/) |
| Vídeo   | El vídeo nativo rinde mejor; se recomienda que dure menos de 2:20                                    | Blogs                                                                           |
| Premium | Unas 10 veces más alcance por post según Buffer, pero **cuesta dinero** (presupuesto 0 €, ADR 0009)  | [Buffer](https://buffer.com/resources//x-premium-review/)                       |
| API     | Pago por uso: 0,015 $ por post y 0,20 $ si lleva enlace; ya no hay plan gratuito para cuentas nuevas | [Docs de X](https://docs.x.com/x-api/getting-started/pricing)                   |

**Entrega por pieza:**

- post principal **sin enlace**, con el enlace en la **primera respuesta** y en la bio;
- hilo de 3–6 posts cuando haya un tutorial;
- clip nativo de 20–45 s;
- versión en inglés solo cuando la pieza vaya al público C1 (creadores técnicos).

### Instagram

| Formato          | Especificación                                                                                                                                                                                                                 | Fuente                                                                                                                                                                                  |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Reel             | 9:16, 1080×1920. Hasta 3 minutos según varias fuentes (otras dicen 90 s; confírmalo en la app). Rinden mejor entre 5 y 25 s                                                                                                    | Blogs                                                                                                                                                                                   |
| Portada del Reel | La cuadrícula del perfil la recorta a **3:4**: deja el título en el centro                                                                                                                                                     | Blogs                                                                                                                                                                                   |
| Carrusel         | 4:5 (1080×1350) o 3:4 (1080×1440). **Todas las láminas se recortan como la primera**                                                                                                                                           | Documentación para desarrolladores de Meta, citada por blogs                                                                                                                            |
| IA               | Desde diciembre de 2026 **no recomienda** posts realistas hechos con IA sin etiqueta, y quien lo repite puede perder alcance en todo el perfil. Usar IA para retocar, escribir pies o hacer gráficos **no** obliga a etiquetar | [TechCrunch](https://techcrunch.com/2026/12/02/instagram-cracks-down-on-undisclosed-realistic-ai-generated-content/) · [Ayuda de Instagram](https://help.instagram.com/761121959519495) |

**Entrega por pieza:**

- Reel de 20–35 s con portada;
- carrusel de 5 láminas en 4:5 hecho con Canva y la marca Glivik;
- pie corto con una sola CTA («enlace en la bio»);
- texto alternativo;
- Story con la etiqueta de enlace.

## 5. Cómo se consigue un vídeo profesional sin presupuesto

El manual exige **demos reales con datos de ejemplo**, no vídeo inventado. Recomiendo esta cadena:

1. **Grabación real con Playwright** (ya está instalado en el proyecto para las pruebas). Graba la web de Glivik (catálogo, ficha, biblioteca, alta de creador) y los artefactos piloto de Glivik. Abre cada uno con datos sintéticos, sigue un guion de clics y graba la pantalla limpia en 1080p, sin notificaciones ni datos personales. Se puede repetir igual cada vez que cambie la versión.
2. **Montaje con Remotion** (vídeo hecho con código React). Remotion tiene [habilidades oficiales para Claude Code](https://www.remotion.dev/docs/agents/skills). Se hacen unas plantillas una vez: entrada de marca, rótulos, subtítulos quemados, zoom sobre el cursor, pantalla final con la CTA. Después, cada vídeo sale en **16:9 para YouTube y 9:16 para Shorts y Reels** desde el mismo proyecto. Su licencia es gratuita para particulares y equipos pequeños: compruébala antes de usarla.
3. **Acabado con ffmpeg:** volumen uniforme, recortes y exportación por red.
4. **Voz:** mejor **la tuya**, grabada con un guion. Da confianza y evita las etiquetas de IA. Si prefieres voz sintética, hay que declararla.
5. **Gráficos fijos** (miniaturas y carruseles) con **Canva**, usando el Brand Kit de Glivik (Inter; ink, paper, signal y lagoon). Canva también genera vídeo con IA (`create-video`), pero gasta tu cupo de IA y produce imagen realista que habría que etiquetar. Lo reservaría para recursos secundarios, nunca para la demo.

Así se evita la penalización de YouTube por contenido masivo: cada pieza enseña la plataforma real o una tarea concreta resuelta con un artefacto piloto.

## 6. Obligaciones legales que el agente debe aplicar

- **Ley europea de IA, art. 50:** obligatoria desde el **2 de agosto de 2026**. Hay que avisar de los deepfakes y del texto generado con IA que informa al público, salvo que haya revisión humana y responsabilidad editorial. La revisión humana de cada pieza también nos protege aquí. Ver la [Comisión Europea](https://digital-strategy.ec.europa.eu/en/faqs/code-practice-transparency-ai-generated-content).
- **Publicidad identificable:** el contenido es de la propia marca Glivik desde sus cuentas, así que no hay que marcarlo como colaboración pagada. Si algún día se paga a alguien para difundirlo, se marca como publicidad desde el principio. Los umbrales del [RD 444/2024](https://www.cuatrecasas.com/es/global/propiedad-intelectual/art/aprobacion-real-decreto-usuarios-especial-relevancia) (300.000 € de ingresos, entre otros) no nos afectan hoy.
- **Sin creadores concretos:** el agente no nombra ni promociona a un creador ni su artefacto sin una decisión expresa tuya (lo comprueba el revisor).
- **Del manual y la especificación:** aviso de independencia de Anthropic; nada de prometer ingresos ni compatibilidad con todo; nada de reseñas ficticias; nada de spam ni de recoger datos de webs; música con licencia comercial.

## 7. Plan de puesta en marcha

| Paso | Qué                                                                                                                                                 | Necesita                               |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------- |
| 1    | ✅ Crear los dos agentes, las seis habilidades y el control automático                                                                              | Hecho                                  |
| 2    | Brand Kit de Glivik en Canva y tres plantillas: miniatura, carrusel y portada de Reel                                                               | Que tu plan de Canva incluya Brand Kit |
| 3    | Primer lote de texto y diseño: convocatoria de Creadores Fundadores (X, Instagram y un Short) y la guía «qué es un artefacto» (tutorial de YouTube) | Fase G0: se permite                    |
| 4    | Plantillas de Remotion y grabación con Playwright                                                                                                   | Un artefacto piloto terminado (C28)    |
| 5    | Prueba de claridad del manual: 5 personas, 10 segundos, objetivo 4 de 5. Ajustar las habilidades con lo aprendido                                   | Tu red de contactos                    |

## 8. Decisiones tuyas

1. **Voz de los vídeos:** tu voz (recomendado) o sintética con aviso.
2. **X Premium:** es lo que más alcance da en X, pero rompe el presupuesto de 0 €. Mientras tanto, enlace en la respuesta.
3. **Quién sale en cámara:** nadie (solo pantalla) o tú en la entrada.
4. **Idiomas:** español en todo e inglés en YouTube (subtítulos y pista de audio) y en las piezas para creadores técnicos. Es lo que propongo.
