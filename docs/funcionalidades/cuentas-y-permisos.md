# Cuentas y permisos

Requisitos: IAM-01 a IAM-06 y PRO-05 de la [especificación V2.0](../producto/especificacion-lanzamiento-v2.md), que manda si hay diferencias.

## Objetivo

Que cada persona entre de forma segura y solo vea y haga lo que le corresponde.

## Alcance

- **Entra:** registro, sesión, datos de la cuenta, roles, verificación en dos pasos, protección contra abusos, suspensión y cierre.
- **No entra:** cuentas de administración públicas y roles que uno mismo se pueda asignar.

## Criterios de aceptación

Resumen de la aceptación de cada requisito. Las reglas y pruebas completas están en la especificación.

- **IAM-01:** un enlace caducado o ya usado no abre sesión.
- **IAM-02:** la persona puede exportar sus datos y pedir la baja, con las excepciones legales documentadas.
- **IAM-03:** nadie lee pedidos, archivos ni borradores de otro usuario.
- **IAM-04:** no se entra en administración sin verificación en dos pasos y los cambios sensibles quedan registrados.
- **IAM-05:** los intentos repetidos se limitan sin revelar si un correo existe.
- **IAM-06:** suspender a un creador impide nuevas ventas y la acción queda registrada.
- **PRO-05:** cada rol tiene permisos explícitos.

## Decisiones relacionadas

- Límites de peticiones: [ADR 0007](../decisiones/0007-cabeceras-y-limites.md).
- Decisiones nuevas: [registro de decisiones](../decisiones.md).

## Estado

Según el repositorio a 2026-12-30. Las tareas se siguen en [pendientes.md](../pendientes.md).

- Hechos en `dev`: IAM-01, IAM-03 y los bloques V7 y V9; hay límites de peticiones por IP.
- Pendientes: activar y exigir la verificación en dos pasos al equipo (R32) y, si se quiere, la entrada con Google y GitHub (R11).
