**01 / FICHA DEL ENTREGABLE**

# Cinco artefactos para el catálogo piloto

Especificación de producto, diseño y construcción en Claude · 08
diciembre 2026 · Versión 1.0

Objetivo: construir cinco herramientas originales descargables y
reproducibles en una cuenta independiente de Claude, con suficiente
calidad visual y funcional para demostrar el marketplace y verificar el
recorrido comercial de principio a fin.

## Selección de artefactos

| **ID / nombre comercial**    | **Categoría y valor**                                | **Precio piloto\*** |
| ---------------------------- | ---------------------------------------------------- | ------------------- |
| D01 · Project Control Studio | Productividad · gestión de proyectos, riesgos y KPIs | 29 €                |
| D02 · Automation ROI Lab     | Automatización · evaluación económica de iniciativas | 19 €                |
| D03 · CSV Insight Studio     | Datos y utilidades · calidad y análisis de CSV       | 19 €                |
| D04 · Trip Planner Studio    | Viajes y planificación · itinerarios y presupuestos  | 9 €                 |
| D05 · Quiz Studio            | Educación · evaluación y aprendizaje interactivo     | Gratis              |

\* Precios de referencia propuestos, no aprobados; el precio final y
fiscalidad se configurarán en el marketplace. Gratuito significa
adquisición con licencia sin cobro. No se inventarán ventas ni reseñas.

## Cómo utilizar este documento

Crear un chat nuevo por artefacto. Copiar el prompt específico completo
de su ficha, generar el resultado en Claude, probarlo, congelar el
código y preparar el paquete. A continuación, ejecutar la prueba de
reconstrucción desde otra cuenta y publicar únicamente si supera el
control de calidad.

## Relación con el documento maestro V2.0

Estos cinco candidatos forman una primera tanda de la PoC POR-01: no
sustituyen las diez muestras originales exigidas ni el objetivo GTM-02
de 30 productos de al menos diez creadores. Aplican PKG-01–06,
MOD-01–04, CAT-04, LIB-01–06, SEC-02 y TST-02–04. El estado inicial es
DISEÑADO; no construido, no probado y no autorizado para venta.

## Índice

Pág. 2–3: contrato de diseño y distribución. Págs. 4–13: cinco fichas y
prompts. Pág. 14: integración y pruebas E2E. Pág. 15: control de
publicación, evidencias y fuentes.

**02 / REQUISITOS TRANSVERSALES**

# Contrato de diseño y experiencia

## Arquitectura de los cinco productos

Una sola página HTML con estilos y JavaScript integrados. Sin backend,
base de datos remota, dependencias externas ni API de Claude en tiempo
de ejecución. La lógica debe funcionar de forma determinista con datos
sintéticos. Claude se utiliza para crear, reconstruir y personalizar el
producto, no como dependencia de cálculo.

| **Componente**         | **Comportamiento esperado y aceptación**                                                                                                                                        |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Cabecera y navegación  | Nombre, versión, etiqueta Demo, selector ES/EN y navegación por secciones. Cambiar idioma no altera datos ni cálculos.                                                          |
| Datos de ejemplo       | Carga inicial reproducible o estado vacío con CTA. Cargar ejemplo sobrescribe solo tras confirmación si existen cambios; nunca datos reales.                                    |
| Formularios            | Etiquetas, unidades, campos obligatorios, límites y errores junto al campo. Guardar inválido no muta estado. IDs únicos.                                                        |
| Indicadores y gráficos | Fórmulas documentadas, leyendas y alternativa textual/tabular; sin valores aleatorios ni métricas inventadas.                                                                   |
| Estado y persistencia  | Estado local en memoria. Exportación JSON con schemaVersion=1 y datos; importar valida antes de sustituir y rechaza versión desconocida. No prometer almacenamiento permanente. |
| Adaptabilidad          | 390 px sin scroll horizontal global; tablas amplias pueden desplazarse dentro de su contenedor. Vista escritorio 1440 px. Foco visible y navegación por teclado.                |
| Privacidad y seguridad | Sin solicitudes de red, formularios externos, eval ni ejecución de datos importados. Mostrar strings como texto. No pedir información personal ni secretos.                     |
| Errores y recuperación | Mensajes claros, estado anterior intacto tras error; confirmación para reinicio o borrado. Sin botones decorativos inoperantes.                                                 |

## Definición de calidad común (C01–C06)

C01 HTML abre y opera en navegador sin red; C02 prueba de reconstrucción
en Claude con cuenta independiente; C03 exportar/reimportar preserva
datos; C04 idioma y responsive correctos; C05 entradas inválidas y
payloads HTML no ejecutados; C06 ningún fallo crítico, bloqueo o
dependencia no declarada. Registrar resultado por entorno, no asumir
equivalencia.

**03 / CONTRATO DE ENTREGA**

# Paquete descargable y reconstrucción

Cada producto tiene un ZIP independiente, slug y versión 1.0.0. El HTML
íntegro es el original de referencia; la reconstrucción en Claude puede
producir una versión diferente. No se vende una URL pública ni se
promete importación nativa o equivalencia binaria.

| **Archivo**                           | **Contenido y validación**                                                                                                                                                                                                                          |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| artifact.html                         | Fuente completa y ejecutable, sin librerías externas; hash SHA-256.                                                                                                                                                                                 |
| manifest.json                         | schemaVersion=1, productId (UUID servidor), version, type=html, entrypoint, locales, compatibility, requirements, dependencies, permissions, installSteps, files (path/size/sha256), licenseId. Excluir hash del propio manifest; hash ZIP externo. |
| INSTALL.md / PROMPT.md                | Pasos de instalación y prompt de reconstrucción exacto; plan/dispositivo probados, límites y solución de errores.                                                                                                                                   |
| LICENSE.md / TESTS.md                 | Licencia aprobada y versionada; fixtures, casos, resultados y pasos manuales. Sin afirmar derechos no revisados.                                                                                                                                    |
| examples/                             | JSON y CSV sintéticos, cuando proceda; nombres y formatos estables.                                                                                                                                                                                 |
| CHANGELOG.md / THIRD_PARTY_NOTICES.md | Cambios 1.0.0, dependencias y licencias reales; si no existen, declarar tras verificar.                                                                                                                                                             |

## Proceso de empaquetado

Verificar archivos, calcular hashes y tamaños fuera del código generado,
completar UUID y licenseId en servidor, crear ZIP sin anidados ni rutas
absolutas/../, symlinks o ejecutables binarios. Límites V2: 25 MB
comprimido, 100 MB expandido, 200 archivos. No incluir material de
marketing en el ZIP salvo que se declare. Mantener el código privado
hasta compra.

## Prompt común de reconstrucción (PROMPT.md)

Adjunto artifact.html y los casos de TESTS.md en TXT/JSON compatibles.
Crea en mi cuenta un artefacto interactivo independiente con las mismas
funciones, fórmulas, pantallas y datos de ejemplo. Conserva ES/EN,
exportación e importación y restricciones de seguridad. No sustituyas
comportamientos por simulaciones ni añadas servicios externos. Si no
puedes ejecutar alguna función, identifícala; compara los resultados con
los casos adjuntos y entrega también el HTML completo. No necesitas la
conversación ni la cuenta del creador.

Adjuntar archivos extraídos individualmente (por ejemplo HTML y TXT de
instrucciones); no asumir que el ZIP completo se admite. Conservar
evidencia de la sesión, compatibilidad real y divergencias.

**04 / D01 · ESPECIFICACIÓN FUNCIONAL**

# Project Control Studio

Productividad · 29 € \| Slug: project-control-studio \| v1.0.0

## Propuesta de valor y usuario objetivo

Una oficina de proyectos ligera para responsables PMO y equipos
pequeños. Centraliza proyectos, avance, presupuesto y riesgos sin hojas
dispersas.

## Pantallas y componentes

| **Pantalla** | **Funcionalidad**                                                                                                                    |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| Overview     | KPIs: total, activos, en riesgo, avance medio y desviación de presupuesto; gráfico por estado.                                       |
| Projects     | Tabla con búsqueda y filtro de estado; alta, edición, borrado confirmado; detalle de fechas, responsable y avance.                   |
| Risks        | Registro vinculado al proyecto, impacto y probabilidad 1–5, score y estado; eliminar proyecto con confirmación de riesgos asociados. |
| Settings     | Idioma, carga de ejemplo, exportación/importación JSON y reinicio.                                                                   |

## Reglas de negocio y modelo de datos

Proyecto: id, nombre, responsable (alias), estado
(planned/active/completed), avance entero 0–100, presupuesto y gasto en
céntimos ≥0, inicio y fin ISO, fin ≥ inicio. Completado implica 100%;
activo admite 0–99%. Riesgo: id, projectId, descripción, probabilidad,
impacto, status open/closed. Score=probabilidad×impacto; en
riesgo=proyecto activo con riesgo abierto ≥15 o gasto mayor que
presupuesto. Avance medio simple de todos; desviación = gasto total −
presupuesto total. No duplicar proyectos en KPI.

## Datos de prueba (fixture)

P1 Atlas active 60%, 10.000/8.000 €; P2 Nova active 40%, 5.000/6.000 €;
P3 Iris completed 100%, 2.000/1.800 €. Fechas 2027-01-01 a 2027-03-31.
Riesgo abierto P1 4×4=16; P2 sin riesgos. IDs P1–P3/R1; responsables
A/B/C.

## Ficha de catálogo y material promocional

Gestiona proyectos, riesgos y presupuestos desde un único dashboard.
Capturas: overview con KPIs, edición de proyecto, registro de riesgos.
Vídeo: cerrar riesgo y comprobar recálculo. No promete gestión
colaborativa ni integración Jira.

**05 / D01 · CONSTRUCCIÓN Y QA**

# Prompt completo para Claude

> Actúa como diseñador de producto y desarrollador frontend senior. Crea
> un artefacto interactivo funcional en Claude y entrega también un
> archivo artifact.html autocontenido (HTML, CSS y JavaScript), no una
> maqueta ni pseudocódigo. Sin CDN, API, IA en ejecución, conexiones
> externas, credenciales, rastreadores ni datos reales. Usa gráficos
> SVG/CSS propios, texto seguro (textContent), validación de entradas,
> estados vacíos y errores visibles. Interfaz ES/EN con selector, diseño
> profesional adaptable a 390 y 1440 px, teclado, foco visible,
> contraste AA y etiquetas accesibles. Datos de ejemplo deterministas,
> botón cargar ejemplo y reiniciar con confirmación; conserva el estado
> en memoria durante la sesión, permite exportar/importar JSON validado
> y declara que la persistencia tras cerrar no está garantizada. Si las
> capacidades de Claude impiden una función, informa de ello sin simular
> éxito. Entrega el HTML completo y los resultados de las pruebas
> realmente ejecutadas; identifica las no ejecutadas.
>
> Producto: Project Control Studio. Implementa Overview, Projects, Risks
> y Settings. CRUD completo de proyectos y riesgos, búsqueda por nombre
> y filtro de estado. Usa los campos, reglas y fixture siguientes.
> Actualiza KPIs inmediatamente tras cambios. Al cerrar un riesgo
> recalcúlalo sin borrar el registro. Si eliminas un proyecto informa de
> los riesgos dependientes y elimínalos solo tras confirmar. Presupuesto
> en céntimos enteros y formato EUR; muestra desviación con signo.
>
> Modelo de datos y reglas: Proyecto: id, nombre, responsable (alias),
> estado (planned/active/completed), avance entero 0–100, presupuesto y
> gasto en céntimos ≥0, inicio y fin ISO, fin ≥ inicio. Completado
> implica 100%; activo admite 0–99%. Riesgo: id, projectId, descripción,
> probabilidad, impacto, status open/closed. Score=probabilidad×impacto;
> en riesgo=proyecto activo con riesgo abierto ≥15 o gasto mayor que
> presupuesto. Avance medio simple de todos; desviación = gasto total −
> presupuesto total. No duplicar proyectos en KPI.
>
> Datos de ejemplo: P1 Atlas active 60%, 10.000/8.000 €; P2 Nova active
> 40%, 5.000/6.000 €; P3 Iris completed 100%, 2.000/1.800 €. Fechas
> 2027-01-01 a 2027-03-31. Riesgo abierto P1 4×4=16; P2 sin riesgos. IDs
> P1–P3/R1; responsables A/B/C.
>
> Crea además INSTALL.md, PROMPT.md y TESTS.md (o sus equivalentes de
> texto descargable); documenta esquema JSON, limitaciones y pasos de
> uso. No inventes resultados ni hashes. Comprueba los siguientes casos
> de aceptación y entrega una versión corregida si detectas fallos.

## Casos de aceptación específicos (todos obligatorios)

| **ID** | **Acción**                       | **Resultado esperado**                                                                                        |
| ------ | -------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| D01-01 | Cargar ejemplo                   | 3 proyectos, 2 activos, 2 en riesgo, avance 66,7%; presupuesto 17.000 €, gasto 15.800 €, desviación −1.200 €. |
| D01-02 | Cerrar R1                        | En riesgo baja a 1; historial no requerido.                                                                   |
| D01-03 | Crear con 110% o fin anterior    | Rechazo; total no cambia.                                                                                     |
| D01-04 | Borrar P1 y cancelar / confirmar | Cancelar conserva datos; confirmar elimina P1 y R1; total 2.                                                  |
| D01-05 | Filtrar completed                | Solo Iris; KPIs globales etiquetados no cambian.                                                              |

Ejecutar además C01–C06. Registrar versión, entorno, resultado observado
y evidencia por caso. Si una descarga interna no funciona en Claude,
declarar limitación y detener certificación del candidato.

**06 / D02 · ESPECIFICACIÓN FUNCIONAL**

# Automation ROI Lab

Automatización · 19 € \| Slug: automation-roi-lab \| v1.0.0

## Propuesta de valor y usuario objetivo

Calculadora de business case para responsables de automatización. Estima
capacidad liberada, ahorro teórico, ROI y recuperación bajo supuestos
editables.

## Pantallas y componentes

| **Pantalla** | **Funcionalidad**                                                                                              |
| ------------ | -------------------------------------------------------------------------------------------------------------- |
| Inputs       | Volumen mensual, minutos manuales, automatización %, tasa de éxito %, coste hora, inversión, coste recurrente. |
| Results      | Horas liberadas/mes, ahorro bruto y neto, ROI 12 meses y payback; avisos de escenario no rentable.             |
| Scenarios    | Comparativa base, conservador y optimista con copias editables de inputs; gráfico acumulado mes 0–12.          |
| Settings     | Idioma, ejemplo, exportación/importación JSON y reset.                                                         |

## Reglas de negocio y modelo de datos

Volumen entero 0–1.000.000; minutos 0–1.440; porcentajes 0–100; coste
hora, inversión y mensual ≥0.
H=volumen×min/60×automatización/100×éxito/100. B=H×coste hora; N=B−coste
mensual; flujo acumulado m=−inversión+m×N.
ROI=(12N−inversión)/inversión×100 si inversión\>0; si no, N/D. Payback=
inversión/N si N\>0 (0 si inversión=0 y N\>0); sin recuperación si N≤0.
No redondear intermedios; mostrar 2 decimales. Ahorro de capacidad no
equivale a reducción real de plantilla.

## Datos de prueba (fixture)

Base: 1.000 casos/mes, 6 min, 80% automatización, 90% éxito, 30 €/h,
inversión 6.000 €, coste mensual 400 €. Conservador: 60% y 80%;
optimista: 90% y 100%; resto igual.

## Ficha de catálogo y material promocional

Calcula y compara el potencial económico de tus automatizaciones.
Capturas: formulario, comparativa y gráfico acumulado. Vídeo: variar
tasa de éxito y comprobar retorno. Sin recomendación financiera ni
conexión a sistemas reales.

**07 / D02 · CONSTRUCCIÓN Y QA**

# Prompt completo para Claude

> Actúa como diseñador de producto y desarrollador frontend senior. Crea
> un artefacto interactivo funcional en Claude y entrega también un
> archivo artifact.html autocontenido (HTML, CSS y JavaScript), no una
> maqueta ni pseudocódigo. Sin CDN, API, IA en ejecución, conexiones
> externas, credenciales, rastreadores ni datos reales. Usa gráficos
> SVG/CSS propios, texto seguro (textContent), validación de entradas,
> estados vacíos y errores visibles. Interfaz ES/EN con selector, diseño
> profesional adaptable a 390 y 1440 px, teclado, foco visible,
> contraste AA y etiquetas accesibles. Datos de ejemplo deterministas,
> botón cargar ejemplo y reiniciar con confirmación; conserva el estado
> en memoria durante la sesión, permite exportar/importar JSON validado
> y declara que la persistencia tras cerrar no está garantizada. Si las
> capacidades de Claude impiden una función, informa de ello sin simular
> éxito. Entrega el HTML completo y los resultados de las pruebas
> realmente ejecutadas; identifica las no ejecutadas.
>
> Producto: Automation ROI Lab. Implementa Inputs, Results, Scenarios y
> Settings. Tres escenarios separados con edición y comparación. Gráfico
> de flujo acumulado del mes 0 al 12 y alternativa tabular. Distingue
> ahorro potencial, coste y flujo de caja; no presentes horas liberadas
> como dinero efectivamente recuperado. Usa estas fórmulas y fixtures
> sin redondeos intermedios.
>
> Modelo de datos y reglas: Volumen entero 0–1.000.000; minutos 0–1.440;
> porcentajes 0–100; coste hora, inversión y mensual ≥0.
> H=volumen×min/60×automatización/100×éxito/100. B=H×coste hora;
> N=B−coste mensual; flujo acumulado m=−inversión+m×N.
> ROI=(12N−inversión)/inversión×100 si inversión\>0; si no, N/D.
> Payback= inversión/N si N\>0 (0 si inversión=0 y N\>0); sin
> recuperación si N≤0. No redondear intermedios; mostrar 2 decimales.
> Ahorro de capacidad no equivale a reducción real de plantilla.
>
> Datos de ejemplo: Base: 1.000 casos/mes, 6 min, 80% automatización,
> 90% éxito, 30 €/h, inversión 6.000 €, coste mensual 400 €.
> Conservador: 60% y 80%; optimista: 90% y 100%; resto igual.
>
> Crea además INSTALL.md, PROMPT.md y TESTS.md (o sus equivalentes de
> texto descargable); documenta esquema JSON, limitaciones y pasos de
> uso. No inventes resultados ni hashes. Comprueba los siguientes casos
> de aceptación y entrega una versión corregida si detectas fallos.

## Casos de aceptación específicos (todos obligatorios)

| **ID** | **Acción**                      | **Resultado esperado**                                           |
| ------ | ------------------------------- | ---------------------------------------------------------------- |
| D02-01 | Ejemplo base                    | 72 h, 2.160 € bruto, 1.760 € neto, ROI 252%, payback 3,41 meses. |
| D02-02 | Escenario conservador           | 48 h, neto 1.040 €, ROI 108%, payback 5,77 meses.                |
| D02-03 | Cambiar éxito a 0%              | 0 h; neto −400 €, ROI −180%, sin recuperación.                   |
| D02-04 | Inversión 0 / minutos negativos | ROI N/D; negativo rechazado; no NaN ni infinito.                 |
| D02-05 | Editar optimista                | Base permanece intacta; gráfico mes 0 = −6.000 € en base.        |

Ejecutar además C01–C06. Registrar versión, entorno, resultado observado
y evidencia por caso. Si una descarga interna no funciona en Claude,
declarar limitación y detener certificación del candidato.

**08 / D03 · ESPECIFICACIÓN FUNCIONAL**

# CSV Insight Studio

Datos y utilidades · 19 € \| Slug: csv-insight-studio \| v1.0.0

## Propuesta de valor y usuario objetivo

Analizador de calidad de archivos CSV sintéticos para usuarios de
operaciones. Detecta registros vacíos, duplicados y distribuciones sin
enviar archivos a un servidor.

## Pantallas y componentes

| **Pantalla** | **Funcionalidad**                                                                                             |
| ------------ | ------------------------------------------------------------------------------------------------------------- |
| Import       | Cargar CSV o pegar texto; selector delimitador coma o punto y coma; vista previa y confirmación.              |
| Quality      | Filas, columnas, celdas vacías, duplicados exactos y tabla por columna; alertas sin corregir silenciosamente. |
| Explore      | Selección de columna numérica, media/mín/máx; filtro por texto y vista paginada de 25 filas.                  |
| Export       | Exportar JSON de sesión y reporte JSON; descargar CSV limpio solo por acción explícita.                       |

## Reglas de negocio y modelo de datos

UTF-8 con BOM opcional, CRLF/LF, campos entre comillas dobles con
separadores, saltos y comillas escapadas. Cabeceras no vacías ni
duplicadas, todas las filas igual longitud; rechazar malformed. Máx. 1
MB, 5.000 filas de datos y 50 columnas. Vacío=trim()=="";
duplicado=igualdad exacta de todas las celdas parseadas, contar
ocurrencias posteriores a primera. Columna numérica: todas las celdas no
vacías son decimales finitos con punto (sin separador de miles) y al
menos una; media excluye vacíos. CSV limpio conserva primera ocurrencia,
no rellena vacíos; neutralizar celdas que empiezan por =,+,-,@ o
controles peligrosos antes de exportar a hoja de cálculo; informar
transformación.

## Datos de prueba (fixture)

CSV: id,team,amount  
1,A,10  
2,B,20  
2,B,20  
3,A,  
4,"C, East",30 (cinco filas). El literal \n representa salto de línea.
Añadir prueba de fórmula =1+1 en columna de texto y comillas escapadas.

## Ficha de catálogo y material promocional

Explora y detecta problemas de calidad de un CSV en segundos. Capturas:
importación, calidad, exploración. Vídeo: cargar fixture y exportar sin
duplicados. No admite Excel nativo ni promete tratamiento de datos
sensibles.

**09 / D03 · CONSTRUCCIÓN Y QA**

# Prompt completo para Claude

> Actúa como diseñador de producto y desarrollador frontend senior. Crea
> un artefacto interactivo funcional en Claude y entrega también un
> archivo artifact.html autocontenido (HTML, CSS y JavaScript), no una
> maqueta ni pseudocódigo. Sin CDN, API, IA en ejecución, conexiones
> externas, credenciales, rastreadores ni datos reales. Usa gráficos
> SVG/CSS propios, texto seguro (textContent), validación de entradas,
> estados vacíos y errores visibles. Interfaz ES/EN con selector, diseño
> profesional adaptable a 390 y 1440 px, teclado, foco visible,
> contraste AA y etiquetas accesibles. Datos de ejemplo deterministas,
> botón cargar ejemplo y reiniciar con confirmación; conserva el estado
> en memoria durante la sesión, permite exportar/importar JSON validado
> y declara que la persistencia tras cerrar no está garantizada. Si las
> capacidades de Claude impiden una función, informa de ello sin simular
> éxito. Entrega el HTML completo y los resultados de las pruebas
> realmente ejecutadas; identifica las no ejecutadas.
>
> Producto: CSV Insight Studio. Implementa Import, Quality, Explore y
> Export. Parser CSV mediante máquina de estados (no split por comas),
> admite delimitador elegido, campos entrecomillados y saltos internos;
> valida límites y errores. Calcula métricas en dataset original, filtra
> vista sin cambiar métricas globales; reporte JSON separado del archivo
> de sesión. Exporta CSV limpio con protección de fórmulas y escapado
> correcto. No subas archivos fuera del artefacto.
>
> Modelo de datos y reglas: UTF-8 con BOM opcional, CRLF/LF, campos
> entre comillas dobles con separadores, saltos y comillas escapadas.
> Cabeceras no vacías ni duplicadas, todas las filas igual longitud;
> rechazar malformed. Máx. 1 MB, 5.000 filas de datos y 50 columnas.
> Vacío=trim()==""; duplicado=igualdad exacta de todas las celdas
> parseadas, contar ocurrencias posteriores a primera. Columna numérica:
> todas las celdas no vacías son decimales finitos con punto (sin
> separador de miles) y al menos una; media excluye vacíos. CSV limpio
> conserva primera ocurrencia, no rellena vacíos; neutralizar celdas que
> empiezan por =,+,-,@ o controles peligrosos antes de exportar a hoja
> de cálculo; informar transformación.
>
> Datos de ejemplo: CSV: id,team,amount
>
> 1,A,10
>
> 2,B,20
>
> 2,B,20
>
> 3,A,
>
> 4,"C, East",30 (cinco filas). El literal \n representa salto de línea.
> Añadir prueba de fórmula =1+1 en columna de texto y comillas
> escapadas.
>
> Crea además INSTALL.md, PROMPT.md y TESTS.md (o sus equivalentes de
> texto descargable); documenta esquema JSON, limitaciones y pasos de
> uso. No inventes resultados ni hashes. Comprueba los siguientes casos
> de aceptación y entrega una versión corregida si detectas fallos.

## Casos de aceptación específicos (todos obligatorios)

| **ID** | **Acción**                             | **Resultado esperado**                                                            |
| ------ | -------------------------------------- | --------------------------------------------------------------------------------- |
| D03-01 | Importar fixture                       | 5 filas, 3 columnas, 1 celda vacía, 1 duplicado; media amount 20, mín 10, máx 30. |
| D03-02 | Exportar limpio                        | 4 filas de datos; vacío conservado; reimportación válida.                         |
| D03-03 | CSV con fila corta / comillas abiertas | Error con fila; dataset anterior intacto.                                         |
| D03-04 | Importar texto =1+1 y \<script\>       | No se ejecuta; exportación CSV neutraliza fórmula y avisa.                        |
| D03-05 | Superar límite o cabeceras repetidas   | Rechazo antes de reemplazar dataset.                                              |

Ejecutar además C01–C06. Registrar versión, entorno, resultado observado
y evidencia por caso. Si una descarga interna no funciona en Claude,
declarar limitación y detener certificación del candidato.

**10 / D04 · ESPECIFICACIÓN FUNCIONAL**

# Trip Planner Studio

Viajes y utilidades · 9 € \| Slug: trip-planner-studio \| v1.0.0

## Propuesta de valor y usuario objetivo

Planificador de viajes y presupuesto manual. Permite organizar días,
actividades y costes sin depender de mapas, reservas o datos en tiempo
real.

## Pantallas y componentes

| **Pantalla**  | **Funcionalidad**                                                                                      |
| ------------- | ------------------------------------------------------------------------------------------------------ |
| Trip overview | Nombre, rango de fechas, viajeros, presupuesto EUR y totales por categoría.                            |
| Itinerary     | Días ordenados, actividades con hora, duración, ubicación libre, coste y categoría; avisos de solapes. |
| Budget        | Desglose por alojamiento, transporte, comida, actividades y otros; restante y coste por persona.       |
| Settings      | Idioma, ejemplo, exportación/importación JSON, reset; sin reservas ni mapas externos.                  |

## Reglas de negocio y modelo de datos

Viaje: título, inicio y fin ISO inclusivos (máximo 31 días), viajeros
entero 1–20, presupuesto céntimos ≥0. Actividad: id, fecha dentro del
viaje, hora HH:mm, duración 1–1.440 min sin cruzar medianoche, título,
lugar libre, categoría, coste total grupo ≥0. Solape si mismo día
inicioA\<finB y inicioB\<finA; aviso no bloqueante. Totales suman una
vez cada actividad, coste/persona=total/viajeros,
restante=presupuesto−total. Reducir rango con actividades fuera requiere
cancelación o confirmación de borrado.

## Datos de prueba (fixture)

Viaje Lisboa ficticio, 10–12 abril 2027, 2 viajeros, 600 €. Alojamiento
10/04 16:00 60 min 240 €; tren 10/04 09:00 120 min 80 €; museo 11/04
10:00 90 min 40 €; comida 11/04 13:00 60 min 60 €. Todos los precios
manuales y ficticios.

## Ficha de catálogo y material promocional

Organiza itinerarios y gastos del viaje en una herramienta personal.
Capturas: timeline, presupuesto y edición. Vídeo: añadir actividad y
detectar solape. No es un motor de reservas.

**11 / D04 · CONSTRUCCIÓN Y QA**

# Prompt completo para Claude

> Actúa como diseñador de producto y desarrollador frontend senior. Crea
> un artefacto interactivo funcional en Claude y entrega también un
> archivo artifact.html autocontenido (HTML, CSS y JavaScript), no una
> maqueta ni pseudocódigo. Sin CDN, API, IA en ejecución, conexiones
> externas, credenciales, rastreadores ni datos reales. Usa gráficos
> SVG/CSS propios, texto seguro (textContent), validación de entradas,
> estados vacíos y errores visibles. Interfaz ES/EN con selector, diseño
> profesional adaptable a 390 y 1440 px, teclado, foco visible,
> contraste AA y etiquetas accesibles. Datos de ejemplo deterministas,
> botón cargar ejemplo y reiniciar con confirmación; conserva el estado
> en memoria durante la sesión, permite exportar/importar JSON validado
> y declara que la persistencia tras cerrar no está garantizada. Si las
> capacidades de Claude impiden una función, informa de ello sin simular
> éxito. Entrega el HTML completo y los resultados de las pruebas
> realmente ejecutadas; identifica las no ejecutadas.
>
> Producto: Trip Planner Studio. Implementa Trip overview, Itinerary,
> Budget y Settings con CRUD de actividades y edición del viaje. Muestra
> días vacíos y avisos de solape (intervalos contiguos no solapan).
> Fecha y hora locales sin conversiones de zona; todos los importes son
> costes manuales del grupo en EUR. No inventes disponibilidad,
> distancias, mapas, recomendaciones ni precios reales. El cambio del
> rango debe advertir de pérdidas.
>
> Modelo de datos y reglas: Viaje: título, inicio y fin ISO inclusivos
> (máximo 31 días), viajeros entero 1–20, presupuesto céntimos ≥0.
> Actividad: id, fecha dentro del viaje, hora HH:mm, duración 1–1.440
> min sin cruzar medianoche, título, lugar libre, categoría, coste total
> grupo ≥0. Solape si mismo día inicioA\<finB y inicioB\<finA; aviso no
> bloqueante. Totales suman una vez cada actividad,
> coste/persona=total/viajeros, restante=presupuesto−total. Reducir
> rango con actividades fuera requiere cancelación o confirmación de
> borrado.
>
> Datos de ejemplo: Viaje Lisboa ficticio, 10–12 abril 2027, 2 viajeros,
> 600 €. Alojamiento 10/04 16:00 60 min 240 €; tren 10/04 09:00 120 min
> 80 €; museo 11/04 10:00 90 min 40 €; comida 11/04 13:00 60 min 60 €.
> Todos los precios manuales y ficticios.
>
> Crea además INSTALL.md, PROMPT.md y TESTS.md (o sus equivalentes de
> texto descargable); documenta esquema JSON, limitaciones y pasos de
> uso. No inventes resultados ni hashes. Comprueba los siguientes casos
> de aceptación y entrega una versión corregida si detectas fallos.

## Casos de aceptación específicos (todos obligatorios)

| **ID** | **Acción**                            | **Resultado esperado**                                                        |
| ------ | ------------------------------------- | ----------------------------------------------------------------------------- |
| D04-01 | Ejemplo                               | 3 días, 4 actividades, total 420 €, restante 180 €, 210 €/persona.            |
| D04-02 | Añadir 11/04 10:30 por 30 min, 20 €   | Aviso de solape con museo; total 440 €, restante 160 €.                       |
| D04-03 | Fecha fuera del viaje o viajeros 0    | Rechazo, sin cambio de totales.                                               |
| D04-04 | Añadir coste 200 € al ejemplo inicial | Total 620 €, restante −20 €, aviso sobrepresupuesto.                          |
| D04-05 | Acortar fin al 10/04                  | Cancelar mantiene todo; confirmar elimina actividades del 11/04, total 320 €. |

Ejecutar además C01–C06. Registrar versión, entorno, resultado observado
y evidencia por caso. Si una descarga interna no funciona en Claude,
declarar limitación y detener certificación del candidato.

**12 / D05 · ESPECIFICACIÓN FUNCIONAL**

# Quiz Studio

Educación · Gratis \| Slug: quiz-studio \| v1.0.0

## Propuesta de valor y usuario objetivo

Herramienta educativa para crear cuestionarios de opción múltiple y
practicar con retroalimentación inmediata. Producto gratuito para
demostrar adquisición sin pago.

## Pantallas y componentes

| **Pantalla** | **Funcionalidad**                                                                           |
| ------------ | ------------------------------------------------------------------------------------------- |
| Library      | Listado de cuestionarios, crear/editar/eliminar, título y descripción.                      |
| Editor       | Preguntas de 4 opciones, una correcta, explicación; añadir/eliminar/reordenar.              |
| Practice     | Elegir quiz, responder una pregunta por pantalla, confirmar, recibir explicación y avanzar. |
| Results      | Aciertos, errores, puntuación y revisión por pregunta; reintentar desde cero.               |

## Reglas de negocio y modelo de datos

Quiz: id, título 1–100 caracteres; 1–50 preguntas para iniciar.
Pregunta: id, enunciado, cuatro opciones distintas no vacías,
correctIndex 0–3, explicación no vacía. Borrador puede tener cero
preguntas; no practicar hasta validación. Un intento conserva snapshot
de preguntas, sin edición en curso (o edición solo tras salir).
Confirmar respuesta una vez, no permitir cambio posterior; progreso
confirmado/total, score=aciertos/total×100; sin cronómetro, sin
aleatoriedad. Exportar cuestionarios y estado de intento validado; no
recopilar datos de menores ni calificaciones externas.

## Datos de prueba (fixture)

Quiz Seguridad digital (3): Q1 ¿Qué ayuda a proteger una cuenta?
\[Reutilizar clave, MFA, Compartir clave, Desactivar alertas\],
correcta 1. Q2 ¿Qué hacer ante un enlace sospechoso? \[Abrirlo,
Reenviarlo, Verificar origen, Dar datos\], correcta 2. Q3 ¿Qué debe
hacerse con una copia de seguridad? \[Probar restauración, Borrarla,
Publicarla, Ignorarla\], correcta 0. Añadir explicaciones breves de cada
correcta.

## Ficha de catálogo y material promocional

Crea cuestionarios y practica con retroalimentación inmediata. Capturas:
editor, pregunta y resultados. Vídeo: completar las tres preguntas y
reintentar. No es una plataforma LMS ni registra notas escolares.

**13 / D05 · CONSTRUCCIÓN Y QA**

# Prompt completo para Claude

> Actúa como diseñador de producto y desarrollador frontend senior. Crea
> un artefacto interactivo funcional en Claude y entrega también un
> archivo artifact.html autocontenido (HTML, CSS y JavaScript), no una
> maqueta ni pseudocódigo. Sin CDN, API, IA en ejecución, conexiones
> externas, credenciales, rastreadores ni datos reales. Usa gráficos
> SVG/CSS propios, texto seguro (textContent), validación de entradas,
> estados vacíos y errores visibles. Interfaz ES/EN con selector, diseño
> profesional adaptable a 390 y 1440 px, teclado, foco visible,
> contraste AA y etiquetas accesibles. Datos de ejemplo deterministas,
> botón cargar ejemplo y reiniciar con confirmación; conserva el estado
> en memoria durante la sesión, permite exportar/importar JSON validado
> y declara que la persistencia tras cerrar no está garantizada. Si las
> capacidades de Claude impiden una función, informa de ello sin simular
> éxito. Entrega el HTML completo y los resultados de las pruebas
> realmente ejecutadas; identifica las no ejecutadas.
>
> Producto: Quiz Studio. Implementa Library, Editor, Practice y Results.
> CRUD de cuestionarios, editor con cuatro opciones y selector de
> correcta, explicaciones y orden de preguntas. Práctica determinista,
> una respuesta confirmada por pregunta, no revelar solución antes de
> confirmar. Permite revisión y reinicio. Captura snapshot de preguntas
> y valida datos importados; no aceptes índices inválidos ni preguntas
> sin explicación.
>
> Modelo de datos y reglas: Quiz: id, título 1–100 caracteres; 1–50
> preguntas para iniciar. Pregunta: id, enunciado, cuatro opciones
> distintas no vacías, correctIndex 0–3, explicación no vacía. Borrador
> puede tener cero preguntas; no practicar hasta validación. Un intento
> conserva snapshot de preguntas, sin edición en curso (o edición solo
> tras salir). Confirmar respuesta una vez, no permitir cambio
> posterior; progreso confirmado/total, score=aciertos/total×100; sin
> cronómetro, sin aleatoriedad. Exportar cuestionarios y estado de
> intento validado; no recopilar datos de menores ni calificaciones
> externas.
>
> Datos de ejemplo: Quiz Seguridad digital (3): Q1 ¿Qué ayuda a proteger
> una cuenta? \[Reutilizar clave, MFA, Compartir clave, Desactivar
> alertas\], correcta 1. Q2 ¿Qué hacer ante un enlace sospechoso?
> \[Abrirlo, Reenviarlo, Verificar origen, Dar datos\], correcta 2. Q3
> ¿Qué debe hacerse con una copia de seguridad? \[Probar restauración,
> Borrarla, Publicarla, Ignorarla\], correcta 0. Añadir explicaciones
> breves de cada correcta.
>
> Crea además INSTALL.md, PROMPT.md y TESTS.md (o sus equivalentes de
> texto descargable); documenta esquema JSON, limitaciones y pasos de
> uso. No inventes resultados ni hashes. Comprueba los siguientes casos
> de aceptación y entrega una versión corregida si detectas fallos.

## Casos de aceptación específicos (todos obligatorios)

| **ID** | **Acción**                              | **Resultado esperado**                                             |
| ------ | --------------------------------------- | ------------------------------------------------------------------ |
| D05-01 | Responder índices 1,0,0                 | 2/3 aciertos, 1 error, 66,7%; revisión coincide.                   |
| D05-02 | Avanzar sin respuesta / doble confirmar | No avanza sin respuesta; no duplica puntuación.                    |
| D05-03 | Crear quiz con opciones repetidas       | Error; no iniciar práctica hasta corregir.                         |
| D05-04 | Reintentar                              | 0 respondidas; mismos 3 ítems; sin resultados previos activos.     |
| D05-05 | Salir durante intento                   | Confirmación; cancelar mantiene intento; confirmar permite editar. |

Ejecutar además C01–C06. Registrar versión, entorno, resultado observado
y evidencia por caso. Si una descarga interna no funciona en Claude,
declarar limitación y detener certificación del candidato.

**14 / INTEGRACIÓN MARKETPLACE**

# Flujos de demostración y pruebas E2E

Publicar estos productos como catálogo de prueba en staging y operar
como comprador, creador y moderador independientes. Las capturas son de
la versión realmente probada; no deben incluir datos de cuenta, rutas
privadas, tokens ni código fuente íntegro.

| **ID / escenario**    | **Secuencia y criterio de aceptación**                                                                                                                                                                   |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E01 · alta creador    | Vendedor habilitado → crear borrador D01 → metadatos/ZIP/precio/licencia → enviar a revisión. Sin autorización o paquete inválido no se publica.                                                         |
| E02 · moderación      | Subir ZIP correcto y otro con ruta ../ o archivo requerido ausente. El válido queda revisable, el otro rechazado; hash y resultado quedan registrados.                                                   |
| E03 · catálogo        | Publicar cinco fichas aprobadas; búsqueda por nombre y filtros categoría/gratis muestran resultados correctos. Cada ficha incluye versión, límites, capturas, descripción, precio y compatibilidad real. |
| E04 · compra pagada   | Comprar D01 en sandbox de pagos; webhook verificado genera pedido, comisión y licencia exactamente una vez; repetir evento no duplica. Descargar desde biblioteca.                                       |
| E05 · compra gratuita | Adquirir D05 sin cobro; crear derecho/licencia y biblioteca una sola vez; no crear payout ni cargo ficticio.                                                                                             |
| E06 · descarga segura | Usuario ajeno no descarga; URL caducada denegada por almacenamiento; comprador autorizado obtiene ZIP que coincide con hash. No publicar URL permanente.                                                 |
| E07 · instalación     | Cuenta B independiente extrae paquete, adjunta HTML e instrucciones, reconstruye y ejecuta todos los casos. No usar conversación, URL privada ni credenciales de A.                                      |
| E08 · actualización   | D02 v1.0.1 de prueba: corregir defecto visual sin cambiar fórmulas; revisión, nuevo hash, descarga según licencia, versión anterior no sobrescrita.                                                      |
| E09 · devolución      | Simular devolución según política aprobada: ledger reversado, derecho futuro revocado según política; archivo ya descargado no puede borrarse del equipo del usuario.                                    |
| E10 · demos seguras   | Ficha solo contiene imagen/vídeo saneados. HTML no se ejecuta en origen marketplace; código privado no accesible antes de licencia.                                                                      |

## Activos por ficha

Tres capturas reales recomendadas (1440×900, 16:10 o recorte coherente),
una captura móvil 390 px, vídeo corto 30–60 s sin audio sensible, texto
ES/EN, alt descriptivo y portada. Publicar en almacenamiento de medios
separado del ZIP. No usar logos de Claude como marca propia ni afirmar
afiliación.

**15 / VERIFICACIÓN Y RELEASE**

# Matriz de portabilidad y autorización

## Matriz de prueba (rellenar por candidato)

| **Entorno objetivo**       | **Qué registrar**                                               | **Estado inicial** |
| -------------------------- | --------------------------------------------------------------- | ------------------ |
| Navegador sin red          | Motor, versión, carga HTML, casos C01 y específicos             | Pendiente          |
| Claude web / Free          | Plan, fecha, capacidades, método, casos C02–C06 y específicos   | Pendiente          |
| Claude web / Pro           | Mismos campos; no inferir por Free                              | Pendiente          |
| Claude móvil (iOS/Android) | Dispositivo, vista, adjuntos, ejecución, descarga, limitaciones | Pendiente          |

Por cada ejecución: ID, versión, hash ZIP, cuenta anonimizada,
cliente/plan, fecha UTC, pasos, tiempo, esperado/observado,
PASS/FAIL/BLOCKED, defectos y evidencia. Compatibilidad solo para
combinaciones que pasen; registrar todos los fallos. Si una capacidad no
está disponible, marcar no compatible, no aprobar por sustitución
silenciosa.

## Gate de aprobación de cada demo

Responsable de producto: revisa ficha y valor real. QA: todos los casos
comunes y específicos superados en entorno anunciado. Seguridad:
análisis estático, ZIP y permisos sin hallazgos críticos/altos abiertos.
Legal: derechos y licencia aprobados. Operaciones: compra/descarga en
staging, actualización y soporte comprobados. Publicación solo con acta
de aprobación y evidencias; si hay fallos, corregir y versionar o
excluir. Ninguno está certificado aún.

## Fuentes y límites de la integración con Claude

Consulta documental: 08/12/2026. Anthropic documenta artefactos,
exportación de diseños a HTML y diferencias con artefactos heredados;
también admite adjuntos HTML. La creación de archivos y ejecución de
código deben estar habilitadas. Estas capacidades no demuestran una
importación nativa universal ni que cada reconstrucción sea fiel.
Verificar planes y capacidades antes de promocionarlos.

Referencias oficiales:
https://support.claude.com/es/articles/17153992-que-son-los-artefactos-y-como-los-uso  
https://support.claude.com/es/articles/8241126-cargar-archivos-en-claude  
https://support.claude.com/es/articles/12111783-crear-y-editar-archivos-con-claude

## Siguiente entregable

Cinco ZIP reales, archivos de fuente, evidencias, medios y fichas de
catálogo aprobadas. Este documento define el diseño y los prompts; no
incluye código generado ni resultados de ejecución. La PoC de diez
muestras y el gate comercial de V2.0 se mantienen sin cambios.
