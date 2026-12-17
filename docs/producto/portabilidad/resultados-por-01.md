# Resultados de la prueba POR-01 (plantilla)

Copia este archivo como `resultados-por-01-AAAA-MM-DD.md` y rellénalo
siguiendo `protocolo-por-01.md`. Valores: PASS (igual que el original),
FAIL (distinto o no funciona), BLOCKED (no se pudo probar).

## Datos de la prueba

| Dato                                 | Valor                                                            |
| ------------------------------------ | ---------------------------------------------------------------- |
| Fecha de inicio (UTC)                |                                                                  |
| Commit de `dev` de los paquetes      |                                                                  |
| Persona que ejecuta                  |                                                                  |
| Cuenta usada (alias, no el correo)   |                                                                  |
| Plan de Claude                       |                                                                  |
| Creación de archivos y artefactos    |                                                                  |
| Memoria de la cuenta desactivada     |                                                                  |
| Umbral de GO fijado antes de empezar | ≥ 8/10 PASS en web, sin fallos C05, formato repetible (ADR 0009) |

## Huellas congeladas

| ID  | SHA-256 del ZIP usado | ¿Coincide con el protocolo? | Motivo si no coincide |
| --- | --------------------- | --------------------------- | --------------------- |
| D01 |                       |                             |                       |
| D02 |                       |                             |                       |
| D03 |                       |                             |                       |
| D04 |                       |                             |                       |
| D05 |                       |                             |                       |
| M06 |                       |                             |                       |
| M07 |                       |                             |                       |
| M08 |                       |                             |                       |
| M09 |                       |                             |                       |
| M10 |                       |                             |                       |

## Resultados en Claude web

Casos 01–05 = casos específicos de la muestra (D0x-01… o M0x-01…).

| ID  | Navegador | Inicio (UTC) | Min | 01  | 02  | 03  | 04  | 05  | C01 | C03 | C04 | C05 | Muestra | Diferencias | Evidencia |
| --- | --------- | ------------ | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | ------- | ----------- | --------- |
| D01 |           |              |     |     |     |     |     |     |     |     |     |     |         |             |           |
| D02 |           |              |     |     |     |     |     |     |     |     |     |     |         |             |           |
| D03 |           |              |     |     |     |     |     |     |     |     |     |     |         |             |           |
| D04 |           |              |     |     |     |     |     |     |     |     |     |     |         |             |           |
| D05 |           |              |     |     |     |     |     |     |     |     |     |     |         |             |           |
| M06 |           |              |     |     |     |     |     |     |     |     |     |     |         |             |           |
| M07 |           |              |     |     |     |     |     |     |     |     |     |     |         |             |           |
| M08 |           |              |     |     |     |     |     |     |     |     |     |     |         |             |           |
| M09 |           |              |     |     |     |     |     |     |     |     |     |     |         |             |           |
| M10 |           |              |     |     |     |     |     |     |     |     |     |     |         |             |           |

## Resultados en móvil (opcional)

| ID  | Dispositivo y sistema | Inicio (UTC) | Min | Muestra | Diferencias | Evidencia |
| --- | --------------------- | ------------ | --- | ------- | ----------- | --------- |
|     |                       |              |     |         |             |           |

## Control: `artifact.html` original sin conexión (C01)

| ID  | Abre y funciona sin red | Notas |
| --- | ----------------------- | ----- |
| D01 |                         |       |
| D02 |                         |       |
| D03 |                         |       |
| D04 |                         |       |
| D05 |                         |       |
| M06 |                         |       |
| M07 |                         |       |
| M08 |                         |       |
| M09 |                         |       |
| M10 |                         |       |

## Repetibilidad

Repite al menos 2 muestras en una conversación nueva (mismo paquete,
misma cuenta) y anota si el resultado es el mismo.

| ID  | Primer resultado | Segundo resultado | ¿Igual? |
| --- | ---------------- | ----------------- | ------- |
|     |                  |                   |         |
|     |                  |                   |         |

## Sustituciones (no cambian la tasa)

| Muestra original | Sustituto | Motivo | Resultado del sustituto |
| ---------------- | --------- | ------ | ----------------------- |
|                  |           |        |                         |

## Resumen

| Dato                                           | Valor   |
| ---------------------------------------------- | ------- |
| Muestras PASS en web (sobre las 10 originales) | \_\_/10 |
| Muestras FAIL                                  |         |
| Muestras BLOCKED                               |         |
| Tiempo medio por muestra (min)                 |         |
| ¿Algún fallo de seguridad (C05)?               |         |
| ¿Formato repetible?                            |         |

**Decisión:** GO / NO-GO

**Motivo (2–3 líneas):**

**Firma y fecha:**
