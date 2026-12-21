# Preguntas para el abogado y el asesor fiscal (D03, D04)

Estado: borrador para llevar a la consulta. Fecha: 2026-12-09.

Este documento recoge lo que Glivik necesita que confirmen un abogado (tareas R6 del panel) y un asesor fiscal (R7) antes de vender con dinero real. Cada pregunta dice qué hemos supuesto en los textos y en el código, para que la respuesta sea «sí» o «no, cambiad esto».

Los textos legales están en `src/lib/legal/documents.ts` y se ven en `/legal/<documento>`. Son borradores.

## Contexto que hay que darles

- Titular: persona física, residente en España. El responsable ha decidido no darse de alta como autónomo.
- Glivik es un mercado de artefactos digitales (aplicaciones, paneles, plantillas) hechos por creadores independientes.
- Cobros con Stripe (Stripe Payments Europe, Irlanda). Los creadores cobran con Stripe Connect; Glivik se queda una comisión del 20 % sobre el importe sin IVA.
- Precio con IVA incluido. Al principio solo vendemos a compradores con dirección en España.
- Al comprar, el comprador marca una casilla en la que pide el acceso inmediato y acepta perder el desistimiento. Guardamos la fecha y las versiones de los textos aceptados, y desde este cambio se lo confirmamos en el correo de compra.

## Para el abogado (R6)

### Consumo

1. **Renuncia al desistimiento.** ¿Basta la casilla del pago más la confirmación en el correo de compra (artículos 98.7 y 103.m del TRLGDCU)? ¿Falta algo en la redacción de la casilla o del correo?
2. **Garantía legal.** Hemos escrito en la política de reembolsos: 2 años; el primer año se presume que el fallo ya existía; remedios: arreglarlo y, si no se puede, rebaja o devolución a elección del comprador. ¿Es correcto para contenido digital de pago único (artículos 114 a 127 bis del TRLGDCU)?
3. **Quién responde ante el comprador.** Hemos supuesto que Glivik responde porque vende en su propio nombre. ¿Es así, o puede limitarse a intermediar?
4. **Actualizaciones.** Decimos que las actualizaciones llegan gratis y que se pueden bajar las versiones anteriores salvo las retiradas por seguridad. ¿Cubre el deber de suministrar actualizaciones del artículo 115 ter?
5. **Ley aplicable y tribunales** (sección 10 de los términos, ahora «PENDIENTE»). ¿Qué ponemos?
6. **Resolución de litigios.** ¿Hace falta mencionar el arbitraje de consumo o alguna otra vía?

### Creadores (relación entre plataforma y profesionales)

7. **Comisionista en nombre propio.** El acuerdo del creador dice que Glivik vende «en su propio nombre y por cuenta del creador». ¿Es la figura correcta? ¿Cambia algo frente a los compradores o frente a los creadores?
8. **Licencia del creador a Glivik.** La hemos ampliado a mundial, no exclusiva, gratuita, por toda la duración de los derechos y con permiso para usar proveedores. ¿Es suficiente frente al artículo 43 de la Ley de Propiedad Intelectual?
9. **Licencias a compradores.** «Uso personal» y «uso comercial», indefinidas y sin reventa. ¿Son claras? ¿Conviene un texto de licencia aparte?
10. **Indemnidad del creador.** ¿Es válida la cláusula si el creador es un consumidor o un particular sin actividad?
11. **Reglamento (UE) 2019/1150 (P2B).** Hemos puesto un preaviso de 15 días para los cambios y una sección sobre cómo se ordenan los artefactos. ¿Falta algo (motivación de suspensiones, sistema interno de reclamaciones, mediadores)?
12. **Reglamento de Servicios Digitales (DSA).** Ya hay denuncias, motivación de retiradas y recurso. Como microempresa, ¿qué obligaciones nos quedan?

### Datos personales

13. Revisión de la política de privacidad y de los encargos del tratamiento (Supabase, Vercel, Stripe, Resend, Sentry, PostHog).
14. **Plazos de conservación** de pedidos y facturas (ahora «PENDIENTE»).
15. **Pruebas de las disputas.** En un contracargo enviamos a Stripe, y Stripe al banco, el correo y nombre de usuario del comprador, la fecha del pago, las versiones aceptadas, el registro de descargas y las solicitudes de devolución (SUP-05). Lo hemos puesto en la política de privacidad con base en el interés legítimo de defender el cobro. ¿Es la base correcta? ¿Basta con informarlo así? (hallazgo S7 de la revisión de seguridad).
16. **Medición sin cookies.** Vercel Analytics y Speed Insights cuentan visitas y miden la velocidad sin instalar cookies. Por prudencia solo se cargan si la persona acepta las cookies de medición. ¿Hace falta ese consentimiento o pueden ir siempre activos?

## Para el asesor fiscal (R7)

### IVA

1. **Glivik como vendedora.** Con la presunción del artículo 9 bis del Reglamento de Ejecución (UE) 282/2011 y el artículo 11.Dos.15.º de la Ley del IVA, ¿Glivik repercute el IVA al comprador por el precio completo? Lo hemos supuesto así.
2. **Parte del creador.** Hemos escrito que al creador le corresponde «el importe sin IVA menos la comisión, más el IVA si tiene que repercutirlo». ¿Es correcto? ¿Qué pasa con creadores que no son empresarios (particulares que venden de vez en cuando)?
3. **Autofacturación.** ¿Podemos emitir nosotros las facturas de los creadores (artículo 5 del RD 1619/2012)? ¿Qué plazo damos para rechazarlas? ¿Qué datos necesitamos de cada creador?
4. **Comisión de Stripe.** Stripe factura desde Irlanda. ¿Inversión del sujeto pasivo en el modelo 303 y declaración en el 349? ¿Hace falta el alta en el ROI?
5. **Solo España al principio.** Hemos decidido no vender fuera de España hasta confirmarlo. Si abrimos a la UE, ¿ventanilla única (OSS) desde el primer euro o umbral de 10 000 € (artículo 73 de la Ley del IVA)?
6. **Creadores de fuera de España.** ¿Cambia algo si el creador reside en otro país de la UE o fuera de ella?

### IRPF y obligaciones formales

7. **Retenciones.** ¿Hay que retener IRPF a los creadores (15 % o 7 %) por lo que les pagamos? Si es así, modelos 111 y 190.
8. **Titular sin alta de autónomo.** El responsable no quiere darse de alta como autónomo. ¿Puede vender así a través de Glivik? ¿Cómo se declaran entonces el IVA de las ventas y la comisión en el IRPF? ¿A partir de qué volumen o habitualidad haría falta el alta?
9. **Facturación verificable (Veri\*factu).** ¿Desde qué fecha nos aplica y qué tiene que cumplir el programa de facturación de Glivik?
10. **DAC7.** ¿Glivik es «operador de plataforma» obligado a informar de los vendedores (modelo 238)? Creemos que no porque Glivik vende en nombre propio, pero queremos confirmarlo.
11. **Saldo negativo de un creador.** Si una devolución deja al creador en negativo, lo descontamos de sus próximas ventas. ¿Cómo se refleja en las facturas y en el IVA?

## Qué haremos con las respuestas

- Cambiar los textos de `src/lib/legal/documents.ts` y subir la fecha `updated` de cada documento cambiado. La fecha forma parte de la versión aceptada en cada pedido.
- Quitar los «PENDIENTE» que se resuelvan.
- Si hay que pedir datos fiscales a los creadores (NIF, régimen de IVA, residencia), añadirlos al alta del creador.
- Registrar las decisiones en `docs/decisiones/0009-decisiones-responsable.md`.
