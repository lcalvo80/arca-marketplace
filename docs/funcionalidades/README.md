# Especificaciones por funcionalidad

Aquí va una especificación por categoría, en un archivo con nombre en minúsculas y con guiones, por ejemplo `autenticacion.md`. Antes de programar una funcionalidad hay que leer la suya.

Los requisitos de origen están en la [especificación V2.0](../producto/especificacion-lanzamiento-v2.md), que manda si hay diferencias. Cita sus ID (CAT-04, PKG-02…) en lugar de copiar el texto.

## Categorías

Lista propuesta por el agente a partir de las áreas de la especificación V2.0; el responsable puede cambiarla.

| Categoría                                                    | Requisitos               |
| ------------------------------------------------------------ | ------------------------ |
| [Catálogo y descubrimiento](catalogo.md)                     | CAT-01 a CAT-06          |
| [Paquetes y versiones](paquetes-y-versiones.md)              | PKG-01 a PKG-06          |
| [Compatibilidad con Claude](compatibilidad.md)               | POR-01 a POR-06          |
| [Cuentas y permisos](cuentas-y-permisos.md)                  | IAM-01 a IAM-06 y PRO-05 |
| [Portal del creador](portal-del-creador.md)                  | VEN-01 a VEN-06          |
| [Revisión y moderación](moderacion.md)                       | MOD-01 a MOD-06          |
| [Compra y pedidos](compra-y-pedidos.md)                      | ORD-01 a ORD-06          |
| [Pagos y liquidaciones](pagos-y-liquidaciones.md)            | PAY-01 a PAY-06 y PRO-03 |
| [Biblioteca e instalación](biblioteca-e-instalacion.md)      | LIB-01 a LIB-06          |
| [Soporte, reseñas y devoluciones](soporte-y-devoluciones.md) | SUP-01 a SUP-06          |
| [Administración](administracion.md)                          | ADM-01 a ADM-06          |

Las áreas que afectan a todo el producto (arquitectura, seguridad, legal, calidad, operación, pruebas y marketing) no tienen archivo propio: se siguen en la especificación, los [runbooks](../runbooks/) y [pendientes.md](../pendientes.md).

## Plantilla

```markdown
# Nombre de la categoría

## Objetivo

Pendiente

## Alcance

- **Entra:** pendiente
- **No entra:** pendiente

## Criterios de aceptación

- [ ] Pendiente

## Decisiones relacionadas

- [AAAA-MM-DD · Título](../decisiones.md)

## Estado

Pendiente
```
