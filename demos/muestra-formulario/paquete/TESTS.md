# Casos de prueba · Inscripciones 1.0.0

> Muestra M09 de la prueba de portabilidad POR-01. No está a la venta.

Pantallas: Inscribirse (Sign up), Inscritos (Attendees) y Ajustes (Settings). Al abrir, la herramienta ya tiene cargado el
ejemplo; «Cargar ejemplo» y «Reiniciar» están en Ajustes.

## Casos específicos (M09)

| ID     | Acción                                            | Resultado esperado                            |
| ------ | ------------------------------------------------- | --------------------------------------------- |
| M09-01 | Enviar el formulario vacío                        | Un error por campo; no se guarda nada.        |
| M09-02 | Inscribir a alguien válido en la sesión de mañana | Total 4; mañana 3 / 5.                        |
| M09-03 | Repetir un correo ya inscrito                     | Error «Ese correo ya está inscrito.»          |
| M09-04 | Exportar CSV con un nombre que empieza por `=`    | La celda lleva un apóstrofo delante (`'=…`).  |
| M09-05 | Llenar una sesión (5 plazas)                      | La sesión aparece «completa» y no admite más. |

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

- Nombre 1–60 caracteres; correo válido y único; edad entera 16–120; comentario ≤ 200.
- Dos sesiones (mañana y tarde) de 5 plazas cada una; hay que aceptar las normas.
- CSV: comillas dobles escapadas; celdas que empiezan por =, +, - o @ con apóstrofo delante.

## Esquema JSON de exportación

```json
{
  "schemaVersion": 1,
  "app": "muestra-formulario",
  "appVersion": "1.0.0",
  "data": {
    "nextId": 4,
    "entries": [
      {
        "id": 1,
        "name": "Lucía Prieto",
        "email": "lucia@example.com",
        "age": 34,
        "session": "morning",
        "notes": ""
      }
    ]
  }
}
```

## Limitaciones

- No envía nada: las inscripciones viven en la página.
- Datos de ejemplo ficticios (`@example.com`).

## Cómo registrar cada ejecución

Usa la plantilla de resultados de POR-01
(`docs/producto/portabilidad/resultados-por-01.md`): ID del caso, huella
SHA-256 del paquete, cuenta anonimizada, cliente y plan de Claude, fecha
UTC, pasos, resultado observado, PASS / FAIL / BLOCKED y evidencia.
