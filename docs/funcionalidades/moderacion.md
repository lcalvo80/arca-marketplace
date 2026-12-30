# Revisión y moderación

Requisitos: MOD-01 a MOD-06 de la [especificación V2.0](../producto/especificacion-lanzamiento-v2.md), que manda si hay diferencias.

## Objetivo

Que solo se publiquen artefactos seguros, permitidos y comprobados, y que cualquiera pueda denunciar un problema.

## Alcance

- **Entra:** análisis de la carga, revisión funcional, estados de publicación, denuncias, recursos y contenido prohibido.
- **No entra:** publicar directamente desde un borrador o ejecutar código del creador en el servidor web.

## Criterios de aceptación

Resumen de la aceptación de cada requisito. Las reglas y pruebas completas están en la especificación.

- **MOD-01:** una carga incompleta, duplicada o maliciosa no genera una versión pública.
- **MOD-02:** las muestras maliciosas se bloquean y un falso positivo se revisa con pruebas.
- **MOD-03:** aprobar exige registro de pruebas, lista completa, autor y fecha; el rechazo explica la causa.
- **MOD-04:** cambiar el ZIP crea otra versión y el historial de estados no se puede modificar.
- **MOD-05:** quien denuncia recibe un número y se puede suspender la versión conservando las pruebas.
- **MOD-06:** los casos prohibidos no se publican.

## Decisiones relacionadas

- Revisión reforzada en salud, finanzas, legal y datos personales: [ADR 0009](../decisiones/0009-decisiones-responsable.md).
- Decisiones nuevas: [registro de decisiones](../decisiones.md).

## Estado

Según el repositorio a 2026-12-30. Las tareas se siguen en [pendientes.md](../pendientes.md).

- Hechos en `dev`: MOD-03 (bloque V5) y los estados de versión (bloque V4).
- En parte: MOD-02, MOD-04 y MOD-05.
- Pendientes: análisis en un entorno aislado (MOD-01), muestras de moderación y validación legal de textos y plazos (R6).
