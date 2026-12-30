# Prueba corta de compatibilidad · 5 productos piloto

Tarea R31 · Requisitos POR-02 y MOD-03 · Casos C02 y E07.

Sirve para demostrar que cada producto piloto se puede reconstruir en Claude y dejarlo registrado. Al terminar, se enciende el interruptor que impide vender sin una prueba vigente.

- **Quién:** el responsable, con una cuenta de Claude distinta de la que creó los productos y sin memoria ni instrucciones sobre Glivik.
- **Dónde:** Claude.ai web, con el plan que tenga esa cuenta (Free o Pro). Con una combinación por producto basta para vender. Las demás seguirán «sin probar» en la ficha.
- **Cuánto:** unos 15–25 minutos por producto [SUPUESTO, el mismo del protocolo POR-01]. Se puede hacer en varios días.

## 1. Probar cada producto

Entra en la [web de pruebas](https://arca-marketplace-git-dev-luis-projects-3c93bbd1.vercel.app) con tu cuenta de administrador y repite estos pasos con cada fila:

| Producto               | Página de revisión                                                                                                              | Empieza la huella por |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------- | --------------------- |
| Project Control Studio | [abrir](https://arca-marketplace-git-dev-luis-projects-3c93bbd1.vercel.app/admin/revision/0ad578a0-5829-448d-9c3b-9da4d6d3344d) | `13ffb28f`            |
| Automation ROI Lab     | [abrir](https://arca-marketplace-git-dev-luis-projects-3c93bbd1.vercel.app/admin/revision/56ea7c42-d548-44b1-8b45-bbdecbefa09b) | `e5f708e0`            |
| CSV Insight Studio     | [abrir](https://arca-marketplace-git-dev-luis-projects-3c93bbd1.vercel.app/admin/revision/8de70a6e-d860-4b12-b446-fc5766e27584) | `d7516dba`            |
| Trip Planner Studio    | [abrir](https://arca-marketplace-git-dev-luis-projects-3c93bbd1.vercel.app/admin/revision/b1b13bb3-7d38-42a1-98c7-b3cc9d64c7dc) | `72a888ac`            |
| Quiz Studio (gratuito) | [abrir](https://arca-marketplace-git-dev-luis-projects-3c93bbd1.vercel.app/admin/revision/7fbc6918-ea76-4ca8-98a0-081ba5d99f34) | `370d45c3`            |

1. Descarga el ZIP **desde esa página**, no desde el repositorio: la prueba se guarda con la huella de esa versión exacta.
2. Descomprímelo. En una conversación nueva de Claude, adjunta `artifact.html` y `TESTS.md`, pega el texto de `PROMPT.md` y envía.
3. Abre el artefacto que entrega Claude y recorre los casos de `TESTS.md`: los cinco propios del producto y los comunes C03, C04 y C05.
4. No pidas a Claude que corrija nada: cuenta el primer resultado.
5. Vuelve a la página de revisión, apartado **Compatibilidad**, y pulsa **Registrar prueba** con:
   - **Combinación:** «Claude.ai web» y tu plan.
   - **Resultado:** «Funciona» solo si pasan todos los casos. Si falla alguno, «Falla» y cuál, en las notas.
   - **Evidencia:** un enlace a una captura o al artefacto, si lo tienes. **Minutos:** lo que tardaste.

## 2. Exigir compatibilidad para vender

Cuando los cuatro productos de pago tengan una prueba superada, entra en [Compatibilidad](https://arca-marketplace-git-dev-luis-projects-3c93bbd1.vercel.app/admin/compatibilidad), marca «Exigir compatibilidad probada para vender» y guarda.

Antes de encenderlo, ten en cuenta que:

- **Las pruebas caducan a los 30 días.** Con el interruptor encendido, un producto con la prueba caducada deja de poder comprarse hasta repetirla. El plazo se cambia en esa misma página.
- Los artículos de demostración de pago no tienen paquete ni pruebas, así que dejarán de poder comprarse en la web de pruebas. Es lo correcto.
- Producción empieza con el interruptor apagado: hay que encenderlo también allí antes de abrir ventas.
