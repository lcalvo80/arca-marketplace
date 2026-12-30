# Paquetes y versiones

Requisitos: PKG-01 a PKG-06 de la [especificación V2.0](../producto/especificacion-lanzamiento-v2.md), que manda si hay diferencias.

## Objetivo

Que cada artefacto se entregue en un paquete completo, verificable y con versiones que no cambian después de venderse.

## Alcance

- **Entra:** contenido del ZIP, manifiesto, límites de carga, versiones, dependencias y plantilla para el creador.
- **No entra:** ejecutables, archivos comprimidos dentro del ZIP, enlaces simbólicos y credenciales.

## Criterios de aceptación

Resumen de la aceptación de cada requisito. Las reglas y pruebas completas están en la especificación.

- **PKG-01:** se rechazan archivos ausentes, rutas inválidas y referencias rotas, con errores que el creador puede corregir.
- **PKG-02:** el manifiesto se valida y la huella SHA-256 coincide con los archivos guardados.
- **PKG-03:** se rechazan las bombas ZIP, las rutas peligrosas y los archivos demasiado grandes.
- **PKG-04:** una versión nueva no sobrescribe la vendida; el comprador recupera la que adquirió.
- **PKG-05:** no se publica un paquete con secretos, datos reales o licencias incompatibles.
- **PKG-06:** un creador prepara un paquete válido sin editar JSON y descarga la plantilla sin comprar.

## Decisiones relacionadas

- Producto como paquete ZIP con versiones inmutables: [ADR 0008](../decisiones/0008-especificacion-v2.md).
- Quien compra recibe todas las versiones futuras: [ADR 0009](../decisiones/0009-decisiones-responsable.md).
- Decisiones nuevas: [registro de decisiones](../decisiones.md).

## Estado

Según el repositorio a 2026-12-30. Las tareas se siguen en [pendientes.md](../pendientes.md).

- Hechos en `dev`: bloques V3 y V4.
- En parte: PKG-03. El análisis aislado ya está hecho: ver [moderación](moderacion.md) (MOD-01).
