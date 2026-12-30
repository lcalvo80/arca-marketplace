# Catálogo y descubrimiento

Requisitos: CAT-01 a CAT-06 de la [especificación V2.0](../producto/especificacion-lanzamiento-v2.md), que manda si hay diferencias.

## Objetivo

Que un visitante encuentre un artefacto, entienda qué compra y pueda decidir con información completa.

## Alcance

- **Entra:** portada, listado, búsqueda y filtros, ficha de producto, perfil público del creador y favoritos.
- **No entra:** demo ejecutable en la ficha (SEC-02): solo imágenes y vídeo.

## Criterios de aceptación

Resumen de la aceptación de cada requisito. Las reglas y pruebas completas están en la especificación.

- **CAT-01:** desde la portada se llega al catálogo y al alta en dos interacciones como máximo, sin enlaces rotos ni testimonios ficticios.
- **CAT-02:** solo aparecen versiones publicadas; nunca borradores, retirados ni bloqueados.
- **CAT-03:** los filtros combinados se conservan en la dirección de la página y hay un aviso cuando no hay resultados.
- **CAT-04:** todos los campos obligatorios se ven antes de comprar y no se muestra el código comercial ni una URL privada.
- **CAT-05:** el perfil no enseña documentos de identidad ni datos privados.
- **CAT-06:** los favoritos se conservan por usuario y las recomendaciones no muestran productos retirados.

## Decisiones relacionadas

- Categorías, navegación y ficha sin demo: [ADR 0008](../decisiones/0008-especificacion-v2.md).
- Decisiones nuevas: [registro de decisiones](../decisiones.md).

## Estado

Según el repositorio a 2026-12-30. Las tareas se siguen en [pendientes.md](../pendientes.md).

- Hechos en `dev`: CAT-01 y CAT-04 (bloque V1), CAT-02, CAT-03, CAT-05 y los favoritos de CAT-06.
- Pendiente de comprobar: las recomendaciones de CAT-06.
