# ADR 0008 — La especificación de lanzamiento V2.0 pasa a ser el documento rector

- **Estado:** Aceptada
- **Fecha:** 2026-12-08
- **Decidido por:** el responsable, al entregar los tres documentos («Continúa el desarrollo del proyecto en base al documento de desarrollo del proyecto. Actualiza todos los componentes ya desarrollados para que estén alineados con este proyecto»).

## Contexto

Hasta ahora el desarrollo seguía `docs/SPEC.md` (fases 0–8). El responsable ha entregado tres documentos nuevos, guardados en [`docs/producto/`](../producto/README.md):

| Documento                                                                                  | Papel                                                                   |
| ------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------- |
| [Especificación de lanzamiento V2.0](../producto/especificacion-lanzamiento-v2.md)         | Documento de desarrollo: 120 requisitos (PRO…ADM, SEC, TEC, TST, OPS…). |
| [Diseño de 5 artefactos demo V1](../producto/artefactos-demo-v1.md)                        | Catálogo piloto D01–D05 y pruebas E01–E10.                              |
| [Estrategia de marketing y comercial V2](../producto/estrategia-marketing-comercial-v2.md) | Captación, creadores fundadores, canales y métricas.                    |

La V2.0 cambia el modelo de producto en varios puntos.

## Decisión

1. **La V2.0 manda.** Si `SPEC.md` y la V2.0 no coinciden, prevalece la V2.0. `SPEC.md` queda como histórico de cómo se construyeron las fases 0–8.
2. **Producto = paquete ZIP** con manifiesto (PKG-01/02), no un único HTML. Las versiones son inmutables y tienen hash (PKG-04).
3. **Sin demo ejecutable en la ficha** (SEC-02, CAT-04, E10). La ficha muestra imágenes y vídeo saneados. La vista previa en vivo ([ADR 0004](0004-vista-previa-aislada.md)) se apaga por defecto y solo se podrá volver a activar con un análisis de amenazas aprobado. El código sigue en el repositorio, desactivado con la variable `LIVE_PREVIEW_ENABLED`.
4. **Compra desactivada hasta el visto bueno legal y fiscal** (POR-06, PAY-06, GATE-06). Interruptor `CHECKOUT_ENABLED`. Mientras esté apagado, los productos de pago muestran «Próximamente» y los gratuitos se pueden conseguir.
5. **Categorías V2** (PRO-04): productividad, negocios, automatización, educación, diseño, desarrollo y utilidades. Las que no están en la lista se retiran y sus productos pasan a la más cercana (negocio y marketing → negocios; datos → utilidades; juegos → educación; salud → productividad). Los enlaces antiguos con `?category=` se redirigen a la nueva.
6. **Navegación V2** (CAT-01): Inicio, Explorar, Categorías, Cómo funciona, Vender, Ayuda y Acceder.
7. **Rutas:** se mantienen las actuales (`/a/[slug]`, `/c/[usuario]`, `/library`, `/dashboard`…). Cambiarlas por las del Anexo A de la V2.0 (`/products/[slug]`, `/creators/[slug]`…) rompería enlaces ya compartidos y el SEO sin aportar funcionalidad. El Anexo A se trata como orientativo; las rutas nuevas (`/help`, `/categories`, `/how-it-works`, `/account/settings`) sí siguen su nombre.
8. **Comisión:** la V2.0 propone un 20 % sobre la base sin IVA. Es una decisión de negocio (D04): se ajusta en `/admin/ajustes` y el código no la fija.
9. **Lo que depende de decisiones D01–D07** (marca, fiscalidad, licencias, territorio, demanda) no se programa como si estuviera resuelto; queda detrás de interruptores o en la lista de decisiones.

## Consecuencias

- El plan de trabajo pasa a [pendientes.md](../pendientes.md), ordenado por requisito V2.0 (bloque «V»).
- La vista previa en vivo deja de ser una promesa del producto; los textos que la mencionan se cambian por «capturas y vídeo».
- Las pruebas E2E se amplían con los escenarios E01–E10 del documento de demos a medida que se construyen.
