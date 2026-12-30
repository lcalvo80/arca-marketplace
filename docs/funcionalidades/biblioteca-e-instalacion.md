# Biblioteca e instalación

Requisitos: LIB-01 a LIB-06 de la [especificación V2.0](../producto/especificacion-lanzamiento-v2.md), que manda si hay diferencias.

## Objetivo

Que quien compra encuentre su artefacto, lo descargue de forma segura y consiga usarlo.

## Alcance

- **Entra:** biblioteca, descarga autorizada, guía de instalación, actualizaciones, retirada de acceso y resultado de la instalación.
- **No entra:** importación automática en Claude y acceso a las conversaciones o la cuenta de Claude del comprador.

## Criterios de aceptación

Resumen de la aceptación de cada requisito. Las reglas y pruebas completas están en la especificación.

- **LIB-01:** cada usuario ve solo sus compras, también las de productos despublicados.
- **LIB-02:** solo se descarga con derecho de acceso y con un enlace temporal, y la huella coincide.
- **LIB-03:** la guía corresponde a la versión descargada y no promete importación automática.
- **LIB-04:** una versión nueva no sustituye a la instalada sin avisar.
- **LIB-05:** sin derecho de acceso no se emiten enlaces nuevos y se avisa a los afectados por seguridad.
- **LIB-06:** descargar no cuenta como instalar; se puede abrir un caso desde la versión.

## Decisiones relacionadas

- Todas las actualizaciones incluidas: [ADR 0009](../decisiones/0009-decisiones-responsable.md).
- Decisiones nuevas: [registro de decisiones](../decisiones.md).

## Estado

Según el repositorio a 2026-12-30. Las tareas se siguen en [pendientes.md](../pendientes.md).

- Hechos en `dev`: LIB-02 y el bloque V6 (LIB-01 y LIB-03 a LIB-06).
- La prueba de instalación con personas se sigue en [compatibilidad](compatibilidad.md).
