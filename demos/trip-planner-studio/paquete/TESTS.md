# Casos de prueba · Trip Planner Studio 1.0.0

Pantallas: Viaje (Trip overview), Itinerario (Itinerary), Presupuesto (Budget) y Ajustes (Settings). Al abrir, la herramienta ya tiene cargado el
ejemplo; «Cargar ejemplo» y «Reiniciar» están en Ajustes.

## Casos específicos (D04)

| ID     | Acción                                    | Resultado esperado                                                                |
| ------ | ----------------------------------------- | --------------------------------------------------------------------------------- |
| D04-01 | Ejemplo                                   | 3 días, 4 actividades, total 420 €, restante 180 €, 210 € por persona.            |
| D04-02 | Añadir el 11/04 a las 10:30, 30 min, 20 € | Aviso de solape con el museo; total 440 €, restante 160 €.                        |
| D04-03 | Fecha fuera del viaje o 0 viajeros        | Rechazo con error junto al campo; los totales no cambian.                         |
| D04-04 | Añadir 200 € al ejemplo inicial           | Total 620 €, restante −20 €, aviso de sobrepresupuesto.                           |
| D04-05 | Acortar el fin al 10/04                   | Cancelar mantiene todo; confirmar elimina las actividades del 11/04; total 320 €. |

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

- Viaje: inicio y fin ISO inclusivos (máximo 31 días), viajeros entero 1–20, presupuesto en céntimos ≥ 0.
- Actividad: fecha dentro del viaje, hora HH:mm, duración 1–1.440 min sin pasar de medianoche, categoría (alojamiento, transporte, comida, actividades, otros), coste ≥ 0.
- Solape si es el mismo día e inicioA < finB e inicioB < finA (las contiguas no se solapan). Es un aviso, no bloquea.
- Coste por persona = total / viajeros. Restante = presupuesto − total.
- Acortar las fechas con actividades fuera pide confirmación; cancelar no cambia nada.

## Esquema JSON de exportación

```json
{
  "schemaVersion": 1,
  "app": "trip-planner-studio",
  "appVersion": "1.0.0",
  "data": {
    "trip": {
      "title": "Lisboa (viaje ficticio)",
      "start": "2027-04-10",
      "end": "2027-04-12",
      "travelers": 2,
      "budgetCents": 60000
    },
    "activities": [
      {
        "id": "A1",
        "date": "2027-04-10",
        "time": "16:00",
        "duration": 60,
        "title": "Alojamiento",
        "place": "",
        "category": "accommodation",
        "costCents": 24000
      }
    ]
  }
}
```

## Limitaciones

- No es un motor de reservas: no consulta mapas, disponibilidad, distancias ni precios reales.
- Todos los importes son costes manuales del grupo en EUR (céntimos enteros).
- Fechas y horas locales, sin conversiones de zona horaria.

## Cómo registrar cada ejecución

ID del caso, versión, huella del ZIP, cuenta anonimizada, cliente y plan
de Claude (o navegador y versión), fecha UTC, pasos, resultado esperado y
observado, PASS / FAIL / BLOCKED y evidencia. Los resultados reales de
cada entorno se registran fuera del paquete; no se dan por buenos
entornos no probados.
