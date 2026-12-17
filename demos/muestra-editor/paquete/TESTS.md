# Casos de prueba · Editor de notas 1.0.0

> Muestra M10 de la prueba de portabilidad POR-01. No está a la venta.

Pantallas: Notas (Notes), Editar (Edit), Vista previa (Preview) y Ajustes (Settings). Al abrir, la herramienta ya tiene cargado el
ejemplo; «Cargar ejemplo» y «Reiniciar» están en Ajustes.

## Casos específicos (M10)

| ID     | Acción                                                        | Resultado esperado                                                               |
| ------ | ------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| M10-01 | Abrir Vista previa                                            | «Lista de la compra» con un título, una lista de 3 elementos y «Pan» en negrita. |
| M10-02 | Escribir en Editar                                            | El recuento de palabras y caracteres cambia mientras se escribe.                 |
| M10-03 | Guardar con el título vacío                                   | Error «El título tiene que tener entre 1 y 80 caracteres.»; la nota no cambia.   |
| M10-04 | Escribir `<img src=x onerror=alert(1)>` y ver la vista previa | Se muestra como texto; no aparece ninguna imagen.                                |
| M10-05 | Crear una nota y borrar otra                                  | La nota nueva queda abierta; borrar pide confirmación.                           |

## Casos comunes

| ID  | Acción                                                            | Resultado esperado                                                                  |
| --- | ----------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| C01 | Abrir `artifact.html` en un navegador sin conexión                | Abre y funciona; no hace ninguna petición de red.                                   |
| C02 | Reconstrucción en Claude con una cuenta independiente (PROMPT.md) | Mismas pantallas, reglas y resultados de los casos.                                 |
| C03 | Exportar JSON y volver a importarlo                               | Los datos se conservan; una versión de esquema distinta de 1 se rechaza.            |
| C04 | Cambiar ES/EN; ver a 390 px y 1440 px                             | Textos traducidos sin cambiar datos; sin desplazamiento horizontal global a 390 px. |
| C05 | Entradas no válidas y textos con HTML (`<img src=x onerror=…>`)   | Error visible y estado intacto; el HTML se muestra como texto, no se ejecuta.       |
| C06 | Uso completo de todas las pantallas                               | Sin fallos críticos, bloqueos ni dependencias no declaradas.                        |

## Reglas

- Hasta 50 notas; título de 1 a 80 caracteres; texto de hasta 5000 caracteres.
- Formato: `# Título`, `## Subtítulo`, `- lista`, `**negrita**` y `*cursiva*`. Nada se interpreta como HTML.
- Palabras = grupos de caracteres separados por espacios.

## Esquema JSON de exportación

```json
{
  "schemaVersion": 1,
  "app": "muestra-editor",
  "appVersion": "1.0.0",
  "data": {
    "nextId": 3,
    "currentId": 1,
    "notes": [
      {
        "id": 1,
        "title": "Lista de la compra",
        "body": "# Compra del sábado\n\n- **Pan** integral"
      }
    ]
  }
}
```

## Limitaciones

- No es un editor Markdown completo (sin enlaces, tablas ni imágenes).
- Sin guardado automático.

## Cómo registrar cada ejecución

Usa la plantilla de resultados de POR-01
(`docs/producto/portabilidad/resultados-por-01.md`): ID del caso, huella
SHA-256 del paquete, cuenta anonimizada, cliente y plan de Claude, fecha
UTC, pasos, resultado observado, PASS / FAIL / BLOCKED y evidencia.
