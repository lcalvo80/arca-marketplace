# Novedades

Qué ha cambiado en el proyecto, por fecha y en lenguaje sencillo, con lo más reciente arriba. El detalle técnico por versión está en el [CHANGELOG](../CHANGELOG.md).

Plantilla: un título `## AAAA-MM-DD` por día y debajo una lista de cambios.

## 2026-12-30

- Auditoría completa y corrección de sus hallazgos (C66): lo que se aprueba ya no se puede cambiar, una devolución no se paga dos veces, cada persona ve solo sus datos y los avisos salen en los dos idiomas.
- Los archivos que suben los creadores pasan por un almacén de cuarentena y se analizan en una máquina aislada antes de la revisión (C65). Hay que activar la tarea `subidas` en Vercel (A7).
- El precio mínimo de un producto de pago pasa de 1 € a 2 €.
- Creación de la estructura de documentación.
- Primeras once especificaciones por categoría en `docs/funcionalidades/`, propuestas a partir de la especificación V2.0.
