# Casos de prueba · CSV Insight Studio 1.0.0

Pantallas: Importar (Import), Calidad (Quality), Explorar (Explore) y Exportar y ajustes (Export). Al abrir, la herramienta ya tiene cargado el
ejemplo; «Cargar ejemplo» y «Reiniciar» están en Ajustes.

## Casos específicos (D03)

| ID     | Acción                                                          | Resultado esperado                                                                                |
| ------ | --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| D03-01 | Importar `examples/fixture.csv`                                 | 5 filas, 3 columnas, 1 celda vacía, 1 duplicada; columna amount: media 20, mínimo 10, máximo 30.  |
| D03-02 | Exportar CSV limpio                                             | 4 filas de datos; la celda vacía se conserva; el CSV resultante se vuelve a importar sin errores. |
| D03-03 | Importar un CSV con una fila corta o con comillas sin cerrar    | Error que indica la fila; el dataset anterior queda intacto.                                      |
| D03-04 | Importar `examples/formulas.csv` (contiene `=1+1` y `<script>`) | Nada se ejecuta (se ve como texto); el CSV exportado neutraliza la fórmula y muestra un aviso.    |
| D03-05 | Superar un límite o repetir cabeceras                           | Rechazo antes de sustituir el dataset.                                                            |

## Casos comunes

| ID  | Acción                                                            | Resultado esperado                                                                  |
| --- | ----------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| C01 | Abrir `artifact.html` en un navegador sin conexión                | Abre y funciona; no hace ninguna petición de red.                                   |
| C02 | Reconstrucción en Claude con una cuenta independiente (PROMPT.md) | Mismas pantallas, fórmulas y resultados de los casos.                               |
| C03 | Exportar JSON y volver a importarlo                               | Los datos se conservan; una versión de esquema distinta de 1 se rechaza.            |
| C04 | Cambiar ES/EN; ver a 390 px y 1440 px                             | Textos traducidos sin cambiar datos; sin desplazamiento horizontal global a 390 px. |
| C05 | Entradas no válidas y textos con HTML (`<img src=x onerror=…>`)   | Error visible y estado intacto; el HTML se muestra como texto, no se ejecuta.       |
| C06 | Uso completo de todas las pantallas                               | Sin fallos críticos, bloqueos ni dependencias no declaradas.                        |

## Reglas y fórmulas

- UTF-8 con BOM opcional, saltos CRLF o LF, campos entre comillas dobles con delimitadores, saltos y comillas escapadas (`""`).
- Analizador por máquina de estados (no divide por comas). Delimitador coma o punto y coma.
- Cabeceras no vacías ni repetidas; todas las filas con el mismo número de campos; si no, se rechaza sin tocar el dataset anterior.
- Vacía = texto sin espacios vacío. Duplicada = todas las celdas iguales a una fila anterior (se cuentan las repeticiones).
- Columna numérica = todas las celdas no vacías son decimales con punto y hay al menos una. La media excluye vacías.
- CSV limpio: conserva la primera aparición, no rellena vacías y neutraliza con `'` las celdas que empiezan por `=`, `+`, `-`, `@`, tabulador o retorno de carro.

## Esquema JSON de exportación

```json
{
  "schemaVersion": 1,
  "app": "csv-insight-studio",
  "appVersion": "1.0.0",
  "data": {
    "dataset": {
      "name": "fixture.csv",
      "delimiter": ",",
      "headers": ["id", "team", "amount"],
      "rows": [
        ["1", "A", "10"],
        ["2", "B", "20"]
      ]
    }
  }
}
```

## Limitaciones

- Solo CSV de texto: no admite Excel nativo (.xlsx).
- Pensado para datos sintéticos: no promete tratamiento de datos sensibles.
- Límites: 1 MB, 5.000 filas de datos y 50 columnas.
- Al exportar a CSV, las celdas que empiezan por `-` también se neutralizan (incluidos números negativos), como pide la especificación.

## Cómo registrar cada ejecución

ID del caso, versión, huella del ZIP, cuenta anonimizada, cliente y plan
de Claude (o navegador y versión), fecha UTC, pasos, resultado esperado y
observado, PASS / FAIL / BLOCKED y evidencia. Los resultados reales de
cada entorno se registran fuera del paquete; no se dan por buenos
entornos no probados.
