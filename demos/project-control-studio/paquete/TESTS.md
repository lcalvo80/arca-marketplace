# Casos de prueba · Project Control Studio 1.0.0

Pantallas: Resumen (Overview), Proyectos (Projects), Riesgos (Risks) y Ajustes (Settings). Al abrir, la herramienta ya tiene cargado el
ejemplo; «Cargar ejemplo» y «Reiniciar» están en Ajustes.

## Casos específicos (D01)

| ID     | Acción                                                      | Resultado esperado                                                                                             |
| ------ | ----------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| D01-01 | Cargar ejemplo                                              | 3 proyectos, 2 activos, 2 en riesgo, avance 66,7 %; presupuesto 17.000 €, gasto 15.800 €, desviación −1.200 €. |
| D01-02 | Cerrar R1 (Riesgos › Cerrar riesgo)                         | En riesgo baja a 1; el riesgo sigue en el registro como cerrado.                                               |
| D01-03 | Crear un proyecto con avance 110 % o fin anterior al inicio | Rechazo con error junto al campo; el total de proyectos no cambia.                                             |
| D01-04 | Borrar P1 y cancelar; después borrar P1 y confirmar         | Cancelar conserva los datos; el aviso menciona R1; confirmar elimina P1 y R1; total 2.                         |
| D01-05 | Filtrar por estado Completado                               | Solo aparece Iris; los indicadores globales del Resumen no cambian.                                            |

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

- Estado `planned`, `active` o `completed`; avance entero 0–100; completado = 100 %; activo = 0–99 %.
- Presupuesto y gasto en céntimos ≥ 0; fecha de fin ≥ inicio (ISO `AAAA-MM-DD`).
- Riesgo: probabilidad e impacto enteros 1–5; puntuación = probabilidad × impacto.
- En riesgo = proyecto activo con un riesgo abierto de puntuación ≥ 15, o con gasto mayor que el presupuesto.
- Avance medio = media simple de todos los proyectos. Desviación = gasto total − presupuesto total.

## Esquema JSON de exportación

```json
{
  "schemaVersion": 1,
  "app": "project-control-studio",
  "appVersion": "1.0.0",
  "data": {
    "projects": [
      {
        "id": "P1",
        "name": "Atlas",
        "owner": "A",
        "status": "active",
        "progress": 60,
        "budgetCents": 1000000,
        "spentCents": 800000,
        "start": "2027-01-01",
        "end": "2027-03-31"
      }
    ],
    "risks": [
      {
        "id": "R1",
        "projectId": "P1",
        "description": "…",
        "probability": 4,
        "impact": 4,
        "status": "open"
      }
    ]
  }
}
```

## Limitaciones

- No es una herramienta colaborativa: cada persona trabaja con su copia en memoria.
- No se integra con Jira ni con ningún otro sistema.
- Importes en euros guardados como céntimos enteros.

## Cómo registrar cada ejecución

ID del caso, versión, huella del ZIP, cuenta anonimizada, cliente y plan
de Claude (o navegador y versión), fecha UTC, pasos, resultado esperado y
observado, PASS / FAIL / BLOCKED y evidencia. Los resultados reales de
cada entorno se registran fuera del paquete; no se dan por buenos
entornos no probados.
