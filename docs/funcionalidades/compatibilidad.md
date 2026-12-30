# Compatibilidad con Claude

Requisitos: POR-01 a POR-06 de la [especificación V2.0](../producto/especificacion-lanzamiento-v2.md), que manda si hay diferencias.

## Objetivo

Que solo se anuncie como compatible lo que se ha probado y que el comprador pueda reconstruir el artefacto en su cuenta.

## Alcance

- **Entra:** prueba de portabilidad, matriz de compatibilidad, instalación guiada, límites de uso y derechos de marca.
- **No entra:** garantizar la importación automática o un resultado idéntico al original.

## Criterios de aceptación

Resumen de la aceptación de cada requisito. Las reglas y pruebas completas están en la especificación.

- **POR-01:** se conservan los resultados de las 10 muestras originales, incluidas las fallidas.
- **POR-02:** la ficha muestra solo combinaciones probadas, con la fecha de la última verificación.
- **POR-03:** al menos 9 de 10 personas sin conocimientos técnicos instalan un producto en 10 minutos o menos.
- **POR-04:** todos los casos obligatorios pasan en una cuenta limpia, sin datos ni credenciales del autor.
- **POR-05:** los requisitos se consultan antes de pagar y, si Claude cambia, se retira la compatibilidad afectada y se avisa.
- **POR-06:** hay un informe legal aprobado antes de activar los pagos.

## Decisiones relacionadas

- Se prueba en Claude.ai web y Claude Code, con Free y Pro, y umbral de POR-01: [ADR 0009](../decisiones/0009-decisiones-responsable.md).
- Decisiones nuevas: [registro de decisiones](../decisiones.md).

## Estado

Según el repositorio a 2026-12-30. Las tareas se siguen en [pendientes.md](../pendientes.md).

- POR-01: GO del responsable el 22/12/2026, sin el detalle de cada muestra.
- Hecha en `dev`: la matriz de POR-02 (bloque V5).
- Pendientes: probar los cinco productos piloto (R31), la prueba con 10 personas (R33) y la revisión legal (R6).
