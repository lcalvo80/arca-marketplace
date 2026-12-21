# Casos de prueba · Calculadora 1.0.0

> Muestra M06 de la prueba de portabilidad POR-01. No está a la venta.

Pantallas: Calcular (Calculate), Historial (History) y Ajustes (Settings). Al abrir, la herramienta ya tiene cargado el
ejemplo; «Cargar ejemplo» y «Reiniciar» están en Ajustes.

## Casos específicos (M06)

| ID     | Acción                           | Resultado esperado                                                               |
| ------ | -------------------------------- | -------------------------------------------------------------------------------- |
| M06-01 | Abrir la herramienta             | El ejemplo muestra 12 + 5 = 17 y un historial de 2 filas.                        |
| M06-02 | Calcular 7 ÷ 0                   | Error «No se puede dividir entre cero.»; el resultado y el historial no cambian. |
| M06-03 | Calcular 0,1 + 0,2               | Resultado 0,3 (redondeo a 10 decimales); se añade al historial.                  |
| M06-04 | Escribir `<b>1</b>` en un número | Error «Escribe un número.»; no se calcula nada.                                  |
| M06-05 | Vaciar el historial              | Pide confirmación; al aceptar queda vacío.                                       |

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

- Operaciones: suma, resta, multiplicación y división. Admite coma o punto decimal.
- Resultado redondeado a 10 decimales; valor absoluto máximo 10^15.
- Historial: las 50 operaciones más recientes.

## Esquema JSON de exportación

```json
{
  "schemaVersion": 1,
  "app": "muestra-calculadora",
  "appVersion": "1.0.0",
  "data": {
    "a": "12",
    "b": "5",
    "op": "add",
    "result": 17,
    "history": [
      {
        "a": 12,
        "b": 5,
        "op": "add",
        "result": 17
      }
    ]
  }
}
```

## Limitaciones

- Sin paréntesis, potencias ni memoria.
- No es una calculadora científica ni financiera.

## Cómo registrar cada ejecución

Usa la plantilla de resultados de POR-01
(`docs/producto/portabilidad/resultados-por-01.md`): ID del caso, huella
SHA-256 del paquete, cuenta anonimizada, cliente y plan de Claude, fecha
UTC, pasos, resultado observado, PASS / FAIL / BLOCKED y evidencia.
