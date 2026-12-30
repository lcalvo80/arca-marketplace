# Glosario

Términos propios de Glivik, tal como se usan en el código y en su documentación. Las traducciones al inglés para textos de marca están en el [glosario ES/EN](../.claude/skills/voz-glivik/glosario.md).

| Término              | Definición                                                                                          |
| -------------------- | --------------------------------------------------------------------------------------------------- |
| Artefacto            | Herramienta hecha con Claude que un creador publica y que se descarga como paquete.                 |
| Paquete              | ZIP con `artifact.html`, `INSTALL.md`, `PROMPT.md`, `LICENSE.md` y `TESTS.md`.                      |
| Manifiesto           | `manifest.json` que genera Glivik con la huella de cada archivo, las dependencias y la licencia.    |
| Reconstruir          | Volver a crear el artefacto en la cuenta de Claude de quien compra, con `PROMPT.md` e `INSTALL.md`. |
| Ficha                | Página pública de un artefacto en el catálogo.                                                      |
| Biblioteca           | Página donde quien compra descarga sus artefactos.                                                  |
| Licencia             | Permiso de uso que se compra: personal o comercial (`license_type`).                                |
| Comisión             | Parte de cada venta que se queda Glivik. Se guarda en puntos básicos (`src/lib/fees.ts`).           |
| Punto básico (bps)   | Centésima parte de un 1 %: 2000 bps son el 20 %.                                                    |
| Libro contable       | Registro de solo anotación con los asientos de ventas, comisiones, reembolsos y ajustes.            |
| Conciliación         | Comparación diaria entre los pagos de Stripe y los registros de Glivik.                             |
| Creadores Fundadores | Los 50 primeros creadores, con comisión del 0 % durante 90 días.                                    |
| `CHECKOUT_ENABLED`   | Interruptor de los pagos. Apagado, los productos de pago muestran «Próximamente».                   |
| RLS                  | Reglas de la base de datos (_Row Level Security_) que limitan qué filas puede ver cada usuario.     |
