# Visión y alcance

Para qué existe Glivik, para quién es y qué entra en el lanzamiento. Es un resumen: si no coincide con la [especificación V2.0](producto/especificacion-lanzamiento-v2.md), manda la especificación.

## Problema

- **Qué hace Glivik:** permite que creadores independientes vendan paquetes descargables de artefactos compatibles con Claude, que el comprador reconstruye y usa en su propia cuenta.
- **Qué problema resuelve, con datos de usuarios reales:** pendiente.

## Usuarios

Roles de la especificación (PRO-05). Una misma cuenta puede comprar y vender.

| Usuario                       | Qué hace en Glivik                              |
| ----------------------------- | ----------------------------------------------- |
| Visitante                     | Consulta el contenido público.                  |
| Comprador                     | Compra, descarga y gestiona sus pedidos.        |
| Creador                       | Publica y gestiona sus productos.               |
| Moderación, soporte, finanzas | Equipo interno; cada rol accede solo a su área. |
| Administrador                 | Gestiona la configuración.                      |

Perfil detallado del comprador y del creador ideales: pendiente de resumir aquí. Hay una propuesta en la [estrategia de marketing](producto/estrategia-marketing-comercial-v2.md).

## Qué entra

- Artefactos HTML/JS autocontenidos, entregados como ZIP con instrucciones y licencia (PRO-04, PKG-01).
- Siete categorías: productividad, negocios, automatización, educación, diseño, desarrollo y utilidades.
- Pago único y productos gratuitos, con licencia personal o comercial.
- Comisión del 20 % sobre el precio sin IVA; 0 % durante 90 días para los 50 primeros Creadores Fundadores.
- Lanzamiento solo en España, precios en euros y web en español e inglés.

Fuente de las condiciones comerciales: [ADR 0009](decisiones/0009-decisiones-responsable.md).

## Qué queda fuera

- Vender acceso a cuentas de Claude, ejecutar las aplicaciones de los compradores o pagar su consumo de IA.
- Demo ejecutable en la ficha: solo imágenes y vídeo (SEC-02).
- Para una fase posterior (PRO-06): lotes, cupones, carrito con varios vendedores, afiliación, suscripciones, otros asistentes e importación automática.
- Vender fuera de España. Después del lanzamiento se prevé la UE y, más tarde, el resto.

## Pendiente

- Objetivos medibles y fecha de lanzamiento: pendiente.
- Validación legal y fiscal del modelo: pendiente (R6 y R7 en [pendientes.md](pendientes.md)).
