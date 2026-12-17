# Protocolo de la prueba de portabilidad POR-01

Versión 1.0 · 17/12/2026 · Requisito POR-01 (P0) de la especificación V2.0
y parte de la puerta de salida GATE-01.

## Para qué sirve

Glivik vende herramientas hechas con Claude en forma de paquete ZIP. Si un
comprador no puede reconstruir la herramienta en **su propia cuenta**, el
negocio no funciona. Esta prueba lo comprueba con 10 muestras antes de
abrir ventas.

- **Quién la ejecuta:** el responsable (tarea T17), con una cuenta de
  Claude que no sea la del autor de las muestras.
- **Qué hace falta:** este protocolo, los 10 ZIP y la plantilla de
  resultados (`resultados-por-01.md`, en esta misma carpeta).
- **Duración estimada:** entre 3 y 5 horas en total, repartibles en
  varios días [SUPUESTO: unos 15–25 minutos por muestra y entorno].

## Las 10 muestras

La especificación pide 10 artefactos representativos. Cinco son las demos
del catálogo piloto y cinco son muestras sencillas hechas solo para esta
prueba (no se venden).

| ID  | Muestra (carpeta en `demos/`)                     | Tipo que cubre según POR-01 |
| --- | ------------------------------------------------- | --------------------------- |
| D01 | Project Control Studio (`project-control-studio`) | Dashboard                   |
| D02 | Automation ROI Lab (`automation-roi-lab`)         | Simulador                   |
| D03 | CSV Insight Studio (`csv-insight-studio`)         | Datos CSV                   |
| D04 | Trip Planner Studio (`trip-planner-studio`)       | Gestor                      |
| D05 | Quiz Studio (`quiz-studio`)                       | Herramienta educativa (1)   |
| M06 | Calculadora (`muestra-calculadora`)               | Calculadora                 |
| M07 | Gráfico de barras (`muestra-graficos`)            | Visualización               |
| M08 | Tres en raya (`muestra-tres-en-raya`)             | Juego                       |
| M09 | Inscripciones (`muestra-formulario`)              | Formulario                  |
| M10 | Editor de notas (`muestra-editor`)                | Editor                      |

(1) La especificación dice «herramienta con IA si procede». No procede:
los paquetes no pueden usar red (SEC-02), así que una herramienta que
llame a una IA no sería portable. D05 ocupa ese hueco.

Cada paquete trae `artifact.html` (la herramienta), `PROMPT.md` (el texto
para reconstruirla), `TESTS.md` (los casos que hay que comprobar),
`INSTALL.md`, `manifest.json` y un ejemplo en `examples/ejemplo.json`.

## Paso 1 · Congelar las muestras (antes de empezar)

«Congelar» significa anotar la huella digital (SHA-256) de cada ZIP. Si
alguien cambia una sola letra del paquete, la huella cambia y se nota.

1. En el repositorio, en la rama `dev` actualizada:
   `pnpm demos:build && pnpm demos:zip`.
2. Se crean los ZIP en `demos/dist/` y el archivo `demos/dist/HUELLAS.md`
   con la huella de cada ZIP y de cada archivo.
3. Copia la huella de cada ZIP en la plantilla de resultados y anota el
   commit de `dev` (`git rev-parse --short HEAD`).
4. Desde ese momento **no se cambia ningún paquete** hasta terminar. Si
   hubiera que corregir uno, se apunta como «sustituto» (ver paso 5).

Huellas de referencia calculadas el 17/12/2026 al preparar la prueba (los
ZIP son reproducibles: mismo contenido, misma huella). Si al regenerarlos
sale otra huella, manda la que salga en ese momento y se anota el motivo.

| ID  | ZIP                                | SHA-256                                                            |
| --- | ---------------------------------- | ------------------------------------------------------------------ |
| D01 | `project-control-studio-1.0.0.zip` | `3a8a75c5b1245d2845055595df5eb68a1ae17c4439a4ed31007dba15a78b5c6f` |
| D02 | `automation-roi-lab-1.0.0.zip`     | `7e70e7a206e4dcfd33988a1e29f80e57aef69ead7e318fe3f13913b650f551a3` |
| D03 | `csv-insight-studio-1.0.0.zip`     | `3c510bca5c513cb56f5b943489a54b71fa26403c28af1d1a81fec76bbe562a48` |
| D04 | `trip-planner-studio-1.0.0.zip`    | `2b3e55349e5b50926c3bca1ecf29b62f9e0d0d1d5845ac4d2317b39658147a5b` |
| D05 | `quiz-studio-1.0.0.zip`            | `4bd634f8052b17554db09d12e18e8f0c6340611f6131c5c12a1020aca84151b6` |
| M06 | `muestra-calculadora-1.0.0.zip`    | `3e81dd359d52e192633f759abf2c1594488e48b2103e9cf2e0956f42679a9b77` |
| M07 | `muestra-graficos-1.0.0.zip`       | `c42299dcab726c65a7ad50c69b06bfa29e86941c772dc9d64e9d3d757af6afda` |
| M08 | `muestra-tres-en-raya-1.0.0.zip`   | `f749a9d1a4c2ba6a4992bcef4266978d0c1285f152287247683a72b1bf0e4237` |
| M09 | `muestra-formulario-1.0.0.zip`     | `fcc4cf99efa72deb245f1aa852061f831717f3df9b3028bba5b0b21e77ebad13` |
| M10 | `muestra-editor-1.0.0.zip`         | `0918a686c85d4d1ec5ca7e134ae20dda1348ce2379b5aad60174aa53e31482bb` |

## Paso 2 · Preparar la cuenta limpia

- Una cuenta de Claude **distinta** de la que creó las muestras, sin
  proyectos, sin instrucciones personalizadas y sin memoria que hable de
  Glivik. Si la cuenta tiene memoria, desactívala o bórrala antes.
- Anota el plan (Free, Pro, Max, Team…) y si la creación de archivos y
  los artefactos están activados.
- En la plantilla la cuenta se identifica con un alias («Cuenta A»), nunca
  con el correo.

## Paso 3 · Reconstruir cada muestra

Repite esto para cada una de las 10 muestras, en **Claude web** (escritorio)
como mínimo. Si hay tiempo, repite en el **móvil** (app de Claude) y anótalo
como fila aparte.

1. Pon en marcha un cronómetro y empieza a grabar la pantalla (o haz
   capturas en cada paso).
2. Descomprime el ZIP. No adjuntes el ZIP entero: adjunta sueltos
   `artifact.html` y `TESTS.md`.
3. Abre una **conversación nueva**, copia el bloque de texto de
   `PROMPT.md` y envíalo con los dos archivos.
4. Cuando Claude entregue el artefacto, ábrelo y recorre los casos de
   `TESTS.md`: primero los específicos (D0x-01…05 o M0x-01…05) y después
   los comunes C01, C03, C04 y C05.
5. Para el cronómetro cuando termines de comprobar los casos.
6. Apunta en la plantilla, para cada caso, PASS (funciona igual), FAIL
   (funciona distinto o no funciona) o BLOCKED (no se pudo probar, por
   ejemplo porque el plan no permite adjuntar archivos).
7. Si algo falla, describe la diferencia con tus palabras y guarda la
   captura. **No pidas a Claude que lo arregle** en esta prueba: el
   primer resultado es el que cuenta. Si quieres, en una fila aparte de
   «segundo intento» anota si se arregló pidiéndolo una vez.

Además, como control, abre el `artifact.html` original en un navegador
sin conexión (caso C01). Debe funcionar siempre: si falla, el problema es
del paquete, no de la reconstrucción.

## Paso 4 · Qué se registra (por muestra y entorno)

Lo pide POR-01: plan, web o móvil, pasos, tiempo, diferencias y
resultados. La plantilla tiene una fila por muestra con estas columnas:

- ID de la muestra y huella del ZIP.
- Cuenta (alias), plan de Claude, cliente (web o móvil, y navegador o
  sistema).
- Fecha y hora (UTC) de inicio y minutos empleados.
- Resultado de cada caso (PASS / FAIL / BLOCKED).
- Resultado de la muestra: **PASS** si todos los casos dan PASS; **FAIL**
  si alguno da FAIL; **BLOCKED** si no se pudo completar.
- Diferencias observadas y enlace a la evidencia (vídeo o capturas).

## Paso 5 · Cómo se cuenta (denominador bruto)

- La tasa de éxito se calcula **siempre sobre las 10 muestras
  originales**: `muestras PASS / 10`. Las que fallan o quedan bloqueadas
  siguen contando en el 10.
- Si una muestra se sustituye por otra (por ejemplo, porque el paquete
  tenía un error), el sustituto se prueba y se informa aparte, pero **no
  cambia** la tasa original.
- No se borra ningún resultado, ni siquiera los fallidos.

## Paso 6 · Decisión GO / NO-GO

Lo que fija la especificación (POR-01 y GATE-01):

- **NO-GO** si ningún formato de reconstrucción es repetible (es decir, si
  el mismo paquete no da el mismo resultado al repetir la prueba).
- Para seguir, cada muestra admitida tiene que pasar **todos** sus casos.
- El informe da la tasa sobre las 10 originales, con su evidencia.

La especificación no fija un umbral numérico. Lo decidió el responsable
el 17/12/2026, antes de ver ningún resultado (ADR 0009):

- **GO** si al menos **8 de las 10** muestras originales dan PASS en
  Claude web, **ninguna** falla por un problema de seguridad (C05) y el
  formato es repetible.
- **NO-GO** en cualquier otro caso.

El tiempo por muestra se apunta para la prueba de instalación con
usuarios (POR-03), pero no cuenta para este GO.

## Paso 7 · Cerrar la prueba

1. Rellena el resumen de la plantilla y firma con fecha la decisión.
2. Guarda la plantilla rellena en esta carpeta como
   `resultados-por-01-AAAA-MM-DD.md` mediante un PR a `dev`. No subas los
   vídeos al repositorio: guarda solo el enlace (por ejemplo, a una
   carpeta privada) [SUPUESTO: los vídeos pesan demasiado para Git].
3. Con resultado GO se pueden registrar las pruebas de compatibilidad de
   las demos (T27, POR-02). Con NO-GO, se revisa el formato del paquete
   antes de abrir ventas.

## Qué ya está comprobado automáticamente

Antes de esta prueba, el repositorio ya comprueba en cada cambio que los
10 `artifact.html` originales funcionan en un navegador: sin red, sin
errores, sin problemas graves de accesibilidad, con importación y
exportación correctas y con los casos específicos de cada muestra
(`demos/pruebas/demos.spec.ts`, `pnpm demos:test`). También que los 10
paquetes pasan la misma validación que la subida de un creador
(`src/lib/package/demos.test.ts`). Lo que **no** se puede automatizar, y
por eso hace falta esta prueba, es la reconstrucción dentro de Claude con
otra cuenta.
