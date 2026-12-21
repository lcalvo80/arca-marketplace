# Casos de prueba · Tres en raya 1.0.0

> Muestra M08 de la prueba de portabilidad POR-01. No está a la venta.

Pantallas: Partida (Game), Marcador (Scoreboard) y Ajustes (Settings). Al abrir, la herramienta ya tiene cargado el
ejemplo; «Cargar ejemplo» y «Reiniciar» están en Ajustes.

## Casos específicos (M08)

| ID     | Acción                                  | Resultado esperado                                                                   |
| ------ | --------------------------------------- | ------------------------------------------------------------------------------------ |
| M08-01 | Abrir Partida                           | Tablero de ejemplo a medias; le toca a X (Ana). Marcador X 2, O 1, empates 1.        |
| M08-02 | Completar una línea                     | Se marca la línea ganadora (3 casillas), el tablero se bloquea y el marcador suma 1. |
| M08-03 | Tocar una casilla ocupada               | No pasa nada; el turno no cambia.                                                    |
| M08-04 | Nueva partida tras una partida empezada | Tablero vacío; empieza el otro jugador.                                              |
| M08-05 | Llenar el tablero sin ganador           | Empate; el marcador de empates suma 1.                                               |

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

- 8 líneas ganadoras (3 filas, 3 columnas, 2 diagonales).
- El turno se deduce del tablero: quien empezó juega cuando hay las mismas fichas de cada uno.
- Nombres de 1 a 20 caracteres; la importación rechaza tableros imposibles.

## Esquema JSON de exportación

```json
{
  "schemaVersion": 1,
  "app": "muestra-tres-en-raya",
  "appVersion": "1.0.0",
  "data": {
    "board": ["X", "O", "", "", "X", "", "", "", "O"],
    "starter": "X",
    "names": {
      "X": "Ana",
      "O": "Bruno"
    },
    "scores": {
      "X": 2,
      "O": 1,
      "draw": 1
    }
  }
}
```

## Limitaciones

- Sin rival automático.
- Sin juego en red.

## Cómo registrar cada ejecución

Usa la plantilla de resultados de POR-01
(`docs/producto/portabilidad/resultados-por-01.md`): ID del caso, huella
SHA-256 del paquete, cuenta anonimizada, cliente y plan de Claude, fecha
UTC, pasos, resultado observado, PASS / FAIL / BLOCKED y evidencia.
