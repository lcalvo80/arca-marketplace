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

## Muestras M06–M10 de la prueba de portabilidad POR-01

Cinco herramientas sencillas que completan, con D01–D05, las 10 muestras que pide POR-01. **No se venden**: solo sirven para comprobar que un paquete se reconstruye en otra cuenta de Claude. Protocolo y plantilla en [docs/producto/portabilidad](../docs/producto/portabilidad/protocolo-por-01.md).

| ID  | Muestra           | Carpeta                                       | Tipo          |
| --- | ----------------- | --------------------------------------------- | ------------- |
| M06 | Calculadora       | [muestra-calculadora](muestra-calculadora/)   | Calculadora   |
| M07 | Gráfico de barras | [muestra-graficos](muestra-graficos/)         | Visualización |
| M08 | Tres en raya      | [muestra-tres-en-raya](muestra-tres-en-raya/) | Juego         |
| M09 | Inscripciones     | [muestra-formulario](muestra-formulario/)     | Formulario    |
| M10 | Editor de notas   | [muestra-editor](muestra-editor/)             | Editor        |

Tienen la misma estructura, los mismos comandos y las mismas pruebas que las demos (casos M0x-01…05 y comunes).

## Estado

**Construido y probado en navegador. No certificado ni autorizado para la venta.**

| Paso                                                     | Estado                                                                                                    |
| -------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Código, ES/EN, ejemplo, exportar/importar, 390 y 1440 px | Hecho                                                                                                     |
| Casos D01-01…D05-05 y comunes C01, C03, C04, C05 + axe   | PASS en Chromium (ver «Evidencias»)                                                                       |
| Paquete válido para Glivik (PKG-01, 02, 03, 05; SEC-02)  | PASS (`src/lib/package/demos.test.ts`)                                                                    |
| C02 · reconstrucción en Claude con cuenta independiente  | GO en POR-01 (responsable, 22/12/2026)                                                                    |
| Matriz Claude web Free / Pro / móvil                     | Pendiente (manual; no se anuncia compatibilidad sin prueba)                                               |
| Texto de licencia `glivik-personal-v1`                   | Pendiente de aprobación legal                                                                             |
| Capturas 1440×900, captura móvil 390 px y vídeo 30–60 s  | Capturas 1440×900 y 390 px publicadas en staging; vídeo pendiente                                         |
| Escenarios E01–E06 y E08–E10 con los ZIP reales          | PASS en local y en CI (`e2e/catalogo-piloto.spec.ts`)                                                     |
| E07 · instalación con otra cuenta de Claude              | Pendiente (manual, como C02)                                                                              |
| Publicación en staging (arca-dev) como catálogo piloto   | Hecho el 22/12/2026, cuenta «Glivik Estudio»; precios propuestos; cobros de Stripe en modo prueba activos |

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

## Escenarios del marketplace (E01–E10)

`e2e/catalogo-piloto.spec.ts` recorre la sección 14 del documento con los cinco paquetes reales de esta carpeta, contra la web compilada y un Supabase local (igual que `e2e/sesiones.spec.ts`). En CI va en el trabajo `e2e-sesiones`. Las capturas de las fichas son reales: se hacen de `artifact.html` a 1440×900 durante la prueba.

| ID  | Qué comprueba                                                                                                                                                               | Resultado (10/12/2026)                        |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| E01 | Sin acuerdo de creador no hay panel; sin paquete no se envía. El creador sube D01, portada, datos, 29 € y licencia personal, y lo envía: queda en revisión y no se ve.      | PASS                                          |
| E02 | ZIP sin `TESTS.md` y ZIP con `../` rechazados con su motivo, sin guardarse. El ZIP de D02 queda en revisión con su huella, que coincide con el archivo guardado.            | PASS, con una brecha (ver abajo)              |
| E03 | Cinco fichas aprobadas: búsqueda por nombre, filtros «Gratis» y «Automatización», y en cada ficha versión, requisitos, captura, descripción, precio y «sin verificar».      | PASS                                          |
| E04 | Compra de D01: aviso de Stripe firmado (el falso se rechaza), repetido y reenviado. Un solo pedido pagado, una licencia, venta y comisión del 20 % (580 de 2.900 céntimos). | PASS (pago simulado; falta la compra real C2) |
| E05 | D05 gratis: una licencia aunque se pulse dos veces, sin pedido ni asientos contables; se descarga con su huella.                                                            | PASS                                          |
| E06 | Una persona ajena no obtiene el paquete (ni por la base de datos ni por el almacenamiento); la URL firmada dura 5 minutos y caduca; el comprador recibe el ZIP exacto.      | PASS                                          |
| E07 | Otra cuenta de Claude reconstruye el producto con el paquete.                                                                                                               | Pendiente: manual                             |
| E08 | D02 1.0.1 (solo un arreglo de estilo): revisión, huella nueva, la 1.0.0 sigue guardada; el comprador ve «Versión nueva», la descarga y las fórmulas dan lo mismo (252 %).   | PASS                                          |
| E09 | Devolución de D01 por aviso de Stripe: pedido devuelto, asiento de devolución una sola vez, cuentas a cero en comisión y fin del acceso futuro.                             | PASS (devolución simulada)                    |
| E10 | La ficha no carga ningún HTML del paquete ni iframes; sin licencia no se leen el prompt, la ruta ni el ZIP.                                                                 | PASS                                          |

**Cómo se simulan los pagos (E04, E09).** La web local arranca con claves de prueba inventadas (`sk_test_e2e_local_sin_red`, `whsec_e2e_local_pruebas`) y la prueba firma los avisos de Stripe con ese secreto. Así se ejecuta el código real del webhook (firma, repetidos, pedido, licencia y libro contable) sin salir a internet. No sustituye a C2 y C15: la compra de verdad en el modo de pruebas de Stripe sigue pendiente de R13, A5 y R23.

**Brecha encontrada (E02).** El documento pide que, de un paquete rechazado, «hash y resultado queden registrados». Hoy el creador ve el motivo, pero el rechazo no se guarda en ningún sitio: solo queda registro de los paquetes aceptados. Queda anotado en el plan para decidir si se guarda (por ejemplo, en la auditoría).

**Observación.** Una ficha que no existe o no está publicada muestra «Aquí no hay nada», pero responde con código 200 en lugar de 404 (efecto de la carga por partes de Next). No expone nada; conviene revisarlo por SEO.

Para ejecutarlo en local hacen falta Docker y la CLI de Supabase; los pasos completos son los del trabajo `e2e-sesiones` de `.github/workflows/ci.yml`:

```bash
supabase start
pnpm build   # con NEXT_PUBLIC_SUPABASE_* del Supabase local
STRIPE_SECRET_KEY=sk_test_e2e_local_sin_red STRIPE_WEBHOOK_SECRET=whsec_e2e_local_pruebas \
E2E_STRIPE_WEBHOOK_SECRET=whsec_e2e_local_pruebas E2E_SUPABASE_URL=… \
pnpm exec playwright test e2e/catalogo-piloto.spec.ts --trace off
```
