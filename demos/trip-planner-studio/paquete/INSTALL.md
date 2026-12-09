# Instalación · Trip Planner Studio 1.0.0

Organiza itinerarios y gastos del viaje en una herramienta personal.

## Opción A · Abrir directamente (sin Claude)

1. Descomprime el paquete en tu ordenador.
2. Abre `artifact.html` con un navegador actual (Chrome, Edge, Firefox o Safari).
3. Funciona sin conexión. Pantallas: Viaje (Trip overview), Itinerario (Itinerary), Presupuesto (Budget) y Ajustes (Settings).

## Opción B · Reconstruirlo en tu cuenta de Claude

1. Descomprime el paquete. No adjuntes el .zip completo: no todos los planes lo admiten.
2. Abre una conversación nueva en Claude con la creación de archivos activada.
3. Adjunta `artifact.html` y `TESTS.md` como archivos sueltos.
4. Copia el texto de `PROMPT.md` y envíalo.
5. Comprueba el resultado con los casos de `TESTS.md`.

## Requisitos

- Navegador actual con JavaScript activado.
- Para la opción B: Claude con artefactos y creación de archivos activados.
- Planes y clientes de Claude probados: **ninguno todavía** (prueba C02 pendiente). La compatibilidad solo se anunciará con evidencia.

## Datos y privacidad

- Todo se calcula dentro de la página. No hay servidor, red, cuentas ni rastreadores.
- El estado vive en memoria: se pierde al cerrar o recargar. Exporta un JSON desde Ajustes para guardarlo.
- Usa solo datos sintéticos o que puedas tratar. La herramienta no pide datos personales.

## Si algo falla

- **La descarga no hace nada (por ejemplo, dentro de un artefacto de Claude):** el JSON o CSV también aparece en un cuadro de texto; selecciónalo y cópialo.
- **«Versión de esquema desconocida» al importar:** el archivo no tiene `schemaVersion: 1` o es de otra herramienta.
- **La reconstrucción en Claude difiere:** compara con `TESTS.md` y pide a Claude que corrija el caso que falla. El `artifact.html` del paquete es el original de referencia.
