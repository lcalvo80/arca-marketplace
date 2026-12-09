# Casos de prueba · Automation ROI Lab 1.0.0

Pantallas: Supuestos (Inputs), Resultados (Results), Escenarios (Scenarios) y Ajustes (Settings). Al abrir, la herramienta ya tiene cargado el
ejemplo; «Cargar ejemplo» y «Reiniciar» están en Ajustes.

## Casos específicos (D02)

| ID     | Acción                                            | Resultado esperado                                                                   |
| ------ | ------------------------------------------------- | ------------------------------------------------------------------------------------ |
| D02-01 | Ejemplo base                                      | 72 h, 2.160 € bruto, 1.760 € neto, ROI 252 %, payback 3,41 meses.                    |
| D02-02 | Escenario conservador                             | 48 h, neto 1.040 €, ROI 108 %, payback 5,77 meses.                                   |
| D02-03 | Cambiar la tasa de éxito del escenario base a 0 % | 0 h; neto −400 €, ROI −180 %, «Sin recuperación».                                    |
| D02-04 | Inversión 0 / minutos negativos                   | ROI N/D; el valor negativo se rechaza; nunca aparece NaN ni infinito.                |
| D02-05 | Editar el escenario optimista                     | El escenario base no cambia; en el gráfico y la tabla el mes 0 del base es −6.000 €. |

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

- Volumen entero 0–1.000.000; minutos 0–1.440; porcentajes 0–100; coste por hora, inversión y coste mensual ≥ 0 (euros).
- H = volumen × minutos / 60 × automatización/100 × éxito/100. Bruto = H × coste hora. Neto = bruto − coste mensual.
- Flujo acumulado del mes m = −inversión + m × neto (meses 0 a 12).
- ROI = (12 × neto − inversión) / inversión × 100 si la inversión es > 0; si no, N/D.
- Payback = inversión / neto si neto > 0 (0 si la inversión es 0); «Sin recuperación» si neto ≤ 0.
- Sin redondeos intermedios; se muestran 2 decimales.

## Esquema JSON de exportación

```json
{
  "schemaVersion": 1,
  "app": "automation-roi-lab",
  "appVersion": "1.0.0",
  "data": {
    "scenarios": {
      "base": {
        "volume": 1000,
        "minutes": 6,
        "automation": 80,
        "success": 90,
        "hourlyCost": 30,
        "investment": 6000,
        "monthlyCost": 400
      },
      "conservative": { "…": "mismos campos" },
      "optimistic": { "…": "mismos campos" }
    }
  }
}
```

## Limitaciones

- Es una estimación con supuestos editables, no una recomendación financiera.
- No se conecta a sistemas reales.
- Las horas liberadas son capacidad potencial: no equivalen a una reducción real de plantilla.

## Cómo registrar cada ejecución

ID del caso, versión, huella del ZIP, cuenta anonimizada, cliente y plan
de Claude (o navegador y versión), fecha UTC, pasos, resultado esperado y
observado, PASS / FAIL / BLOCKED y evidencia. Los resultados reales de
cada entorno se registran fuera del paquete; no se dan por buenos
entornos no probados.
