# Moderar denuncias (MOD-05, MOD-06)

Qué hacer cuando llega una denuncia sobre un producto. Lo hace una persona con el rol de **moderación** (o admin) en **Administración → Denuncias** (`/admin/reportes`).

## 1. Ordenar

- Las denuncias **urgentes** (código dañino, datos personales, contenido ilegal) salen primero. Revísalas el mismo día.
- Cada denuncia muestra su número (#), el motivo, el detalle, la **versión denunciada** con su huella SHA-256 y, si la hay, la prueba enlazada. La huella sirve para comprobar el paquete aunque el creador suba otra versión.
- Si la denuncia es sobre un producto tuyo, no puedes decidirla: pásala a otra persona.

## 2. Revisar

1. Pulsa **Marcar en revisión** para que el resto del equipo sepa que la llevas.
2. Abre el producto (enlace del título) y compara con la [política de contenido prohibido](/legal/contenido-prohibido).
3. Si el caso es dudoso, pide una segunda opinión antes de decidir.

## 3. Decidir

Escribe siempre el **motivo de la decisión**: lo recibe por correo quien denunció y, si actúas, el creador. Nunca incluyas datos de quien denunció.

| Situación                                         | Botón         | ¿Suspender?                                 |
| ------------------------------------------------- | ------------- | ------------------------------------------- |
| No hay incumplimiento                             | Descartar     | No (no se permite)                          |
| Incumplimiento leve que el creador puede corregir | Hemos actuado | No; pide el cambio al creador por soporte   |
| Riesgo para quien lo usa o infracción clara       | Hemos actuado | Sí: sale del catálogo y no se puede comprar |

Quien ya compró el producto lo conserva. Al suspender, Glivik avisa por correo a quienes lo tienen en su biblioteca (sin decir quién denunció). Si el motivo es código dañino, datos personales o contenido ilegal, el aviso les recomienda dejar de usarlo; a todos les recuerda que pueden pedir una devolución desde el pedido.

## 4. Recurso y levantamiento

- **Recurso formal** en `/recurso/<id>` (enlazado desde los correos de decisión y desde «Mis denuncias»): el creador recurre una denuncia resuelta contra su producto y quien denunció (con cuenta) una descartada. Hay **seis meses** desde la decisión y un recurso por persona.
- Los recursos abiertos salen arriba en `/admin/reportes`, con **72 horas** para responder. Los decide **otra persona**: el sistema no deja hacerlo a quien tomó la decisión ni al creador del producto. La decisión se motiva y le llega por correo a quien recurrió.
- Si gana el creador, se levanta la suspensión sola. Si gana quien denunció, la denuncia vuelve a «En revisión» para decidirla de nuevo.
- Quien denunció sin cuenta sigue pidiendo otra revisión desde la ayuda con el número de denuncia.
- Para levantar una suspensión sin recurso, en **Todas** pulsa **Levantar** y explica el motivo.
- Si un creador reincide, bloquéalo en **Usuarios** (suspensión de cuenta revisable).

## 5. Pendiente

- Validar con el abogado los plazos y textos del recurso (R6).
- Corpus de moderación (casos permitido, infractor y ambiguo) para formar al equipo.
