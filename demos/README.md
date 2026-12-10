# Catálogo piloto · artefactos demo D01–D05

Los cinco productos del documento [artefactos-demo-v1.md](../docs/producto/artefactos-demo-v1.md), construidos y empaquetados para subirlos a Glivik como cualquier creador.

| ID  | Producto               | Carpeta                                           | Precio piloto\* |
| --- | ---------------------- | ------------------------------------------------- | --------------- |
| D01 | Project Control Studio | [project-control-studio](project-control-studio/) | 29 €            |
| D02 | Automation ROI Lab     | [automation-roi-lab](automation-roi-lab/)         | 19 €            |
| D03 | CSV Insight Studio     | [csv-insight-studio](csv-insight-studio/)         | 19 €            |
| D04 | Trip Planner Studio    | [trip-planner-studio](trip-planner-studio/)       | 9 €             |
| D05 | Quiz Studio            | [quiz-studio](quiz-studio/)                       | Gratis          |

\* Precios de referencia propuestos en el documento, **no aprobados**. Se fijan en la ficha de Glivik.

## Estado

**Construido y probado en navegador. No certificado ni autorizado para la venta.**

| Paso                                                     | Estado                                                      |
| -------------------------------------------------------- | ----------------------------------------------------------- |
| Código, ES/EN, ejemplo, exportar/importar, 390 y 1440 px | Hecho                                                       |
| Casos D01-01…D05-05 y comunes C01, C03, C04, C05 + axe   | PASS en Chromium (ver «Evidencias»)                         |
| Paquete válido para Glivik (PKG-01, 02, 03, 05; SEC-02)    | PASS (`src/lib/package/demos.test.ts`)                      |
| C02 · reconstrucción en Claude con cuenta independiente  | Pendiente (manual)                                          |
| Matriz Claude web Free / Pro / móvil                     | Pendiente (manual; no se anuncia compatibilidad sin prueba) |
| Texto de licencia `glivik-personal-v1`                     | Pendiente de aprobación legal                               |
| Capturas 1440×900, captura móvil 390 px y vídeo 30–60 s  | Pendiente                                                   |
| Publicación en staging y escenarios E01–E10              | Pendiente                                                   |

## Estructura

```text
demos/
├─ _comun/           base compartida: estilos, idioma, navegación, diálogos, JSON
├─ <producto>/
│  ├─ src/           código del producto (meta.json, panels.html, app.js)
│  └─ paquete/       contenido exacto del ZIP
│     ├─ artifact.html   generado: base común + código del producto, un solo archivo
│     ├─ INSTALL.md · PROMPT.md · LICENSE.md · TESTS.md
│     ├─ CHANGELOG.md · THIRD_PARTY_NOTICES.md · manifest.json
│     └─ examples/      ejemplo.json (exportado de la propia app) y CSV en D03
├─ pruebas/          pruebas Playwright de los casos de aceptación
└─ dist/             ZIP y HUELLAS.md (generados, no se suben al repositorio)
```

El `manifest.json` del paquete solo lleva lo que sabe el autor. Glivik asigna `productId`, versión y licencia y calcula las huellas al subirlo (PKG-02).

## Comandos

| Comando               | Qué hace                                                                 |
| --------------------- | ------------------------------------------------------------------------ |
| `pnpm demos:build`    | Genera cada `paquete/artifact.html` a partir de `_comun/` y `src/`       |
| `pnpm demos:examples` | Abre cada demo, pulsa «Exportar» y guarda `examples/ejemplo.json`        |
| `pnpm demos:test`     | Ejecuta los casos de aceptación en escritorio (1440 px) y móvil (390 px) |
| `pnpm demos:zip`      | Genera `dist/<slug>-1.0.0.zip` y `dist/HUELLAS.md` con SHA-256 reales    |

Tras cambiar `src/` o `_comun/`: `pnpm demos:build`, `pnpm demos:test`, y crear una versión nueva (1.0.1…) en `meta.json` y `CHANGELOG.md` del paquete. Una versión publicada no se sobrescribe.

## Decisiones de construcción

- **Sin dependencias ni red.** Una política de seguridad (`connect-src 'none'`) en el propio HTML impide cualquier petición. Sin `eval`, sin almacenamiento del navegador; todo texto se pinta como texto.
- **Descargas.** Dentro de un artefacto de Claude la descarga puede estar bloqueada; por eso cada exportación aparece también en un cuadro de texto para copiarla.
- **Diálogos propios** en lugar de `confirm()` del navegador, que algunos entornos aislados bloquean.
- **Ajustes.** D03 pone idioma, ejemplo, JSON y reinicio en «Exportar y ajustes»; D05 añade una pestaña «Ajustes» a sus cuatro pantallas.
- **Interpretaciones del documento.** «En riesgo» (D01) exige que el proyecto esté activo en las dos condiciones. D03 neutraliza también las celdas que empiezan por `-` (incluidos números negativos), como dice la regla. Las explicaciones de D05 y la descripción de R1 en D01 son textos breves sintéticos que pedía el documento.

## Evidencias

Ejecución automatizada del 9 de diciembre de 2026 (UTC), entorno de desarrollo sin red:

- Navegador: Chromium 158.0.8127.88 (Playwright 1.65.2), vistas 1440×900 y 390×844.
- `pnpm demos:test`: 88 pruebas, 88 PASS (44 por vista): casos D01-01…D05-05, C01, C03, C04, C05 y axe sin fallos graves.
- `pnpm test` (`src/lib/package/demos.test.ts`): los cinco paquetes pasan la validación de subida de Glivik sin bloqueos ni avisos.

Esto **no** cubre C02 ni ningún plan o cliente de Claude: hay que registrar esas ejecuciones por separado (versión, huella del ZIP, cuenta anonimizada, plan, fecha, resultado) antes de anunciar compatibilidad.
