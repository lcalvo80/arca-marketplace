# Casos de prueba · Gráfico de barras 1.0.0

> Muestra M07 de la prueba de portabilidad POR-01. No está a la venta.

Pantallas: Datos (Data), Gráfico (Chart) y Ajustes (Settings). Al abrir, la herramienta ya tiene cargado el
ejemplo; «Cargar ejemplo» y «Reiniciar» están en Ajustes.

## Casos específicos (M07)

| ID     | Acción                           | Resultado esperado                                                               |
| ------ | -------------------------------- | -------------------------------------------------------------------------------- |
| M07-01 | Abrir Gráfico                    | «Ventas por mes»: total 4.380 €, máximo Marzo · 1.430 €, media 1.095 €, 4 filas. |
| M07-02 | Ordenar de mayor a menor         | Barras en orden Marzo, Enero, Febrero, Abril; los datos no cambian.              |
| M07-03 | Añadir una fila con valor −5     | Error «Valor entre 0 y 1.000.000.000.»; no se añade.                             |
| M07-04 | Añadir la etiqueta `<b>Mayo</b>` | La etiqueta se muestra como texto, sin negrita.                                  |
| M07-05 | Borrar una fila                  | Pide confirmación; los totales se recalculan.                                    |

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

- Hasta 20 filas; etiqueta de 1 a 40 caracteres; valor de 0 a 1.000.000.000.
- Total = suma; media = total / filas; máximo = fila de mayor valor.
- Orden: original, de mayor a menor o de menor a mayor.

## Esquema JSON de exportación

```json
{
  "schemaVersion": 1,
  "app": "muestra-graficos",
  "appVersion": "1.0.0",
  "data": {
    "title": "Ventas por mes",
    "unit": "€",
    "sort": "none",
    "rows": [
      {
        "label": "Enero",
        "value": 1200
      }
    ]
  }
}
```

## Limitaciones

- Solo barras horizontales.
- Sin importación de CSV.

## Cómo registrar cada ejecución

Usa la plantilla de resultados de POR-01
(`docs/producto/portabilidad/resultados-por-01.md`): ID del caso, huella
SHA-256 del paquete, cuenta anonimizada, cliente y plan de Claude, fecha
UTC, pasos, resultado observado, PASS / FAIL / BLOCKED y evidencia.
