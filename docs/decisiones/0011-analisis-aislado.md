# ADR 0011 — Los paquetes se analizan en un entorno aislado

- **Estado:** Aceptada (decisión técnica; no cambia precios ni reglas de negocio)
- **Fecha:** 2026-12-30
- **Requisitos:** MOD-01, MOD-02, PKG-04, SEC-02

## Contexto

Un paquete es un ZIP que manda alguien en quien no hay que confiar. Hasta ahora el navegador lo subía al almacén definitivo y la propia web lo abría y lo analizaba. Dos problemas:

1. Un ZIP preparado para atacar al analizador lo haría dentro de la web, donde están las claves de Supabase y Stripe.
2. El análisis se podía saltar. Con su sesión y la API de Supabase, una cuenta creadora podía crear una versión a mano o cambiar el ZIP de una ya aprobada. La huella guardada delataba el cambio, pero nada lo impedía.

## Decisión

1. **Cuarentena.** El ZIP va a un almacén privado aparte (`package-quarantine`), sin ninguna regla de acceso: solo se escribe con la URL firmada que da el servidor y solo el servidor lo lee.
2. **Análisis aislado.** En Vercel, cada paquete se analiza en una máquina virtual desechable ([Vercel Sandbox](https://vercel.com/docs/sandbox)), sin red, sin claves y con un minuto de límite. Lo que devuelve tampoco se da por bueno: se comprueba su forma, el producto, la versión y el tamaño.
3. **Solo el servidor crea versiones y guarda paquetes finales**, y solo con un análisis correcto. La cuenta creadora ya no puede escribir en `artifact_versions` ni en `artifact-files`, ni borrar el ZIP de una versión revisada.
4. **Un fallo nunca aprueba.** Si la máquina no está disponible, el paquete vuelve a la cola: 20 segundos, 2 minutos, 10 minutos y 1 hora. Al quinto fallo se para y la persona puede subirlo otra vez. No hay plan B que analice dentro de la web.
5. **Trabajos.** La cola es la tabla `package_uploads`. Terminar una subida dos veces no crea dos trabajos, y un análisis que muere a medias lo retoma otro sin que el primero pueda escribir después.
6. **Limpieza.** La tarea `subidas`, cada hora, retoma lo pendiente y borra de la cuarentena lo que tenga más de 3 horas.

El recorrido no publica nada: la versión queda **en revisión** y la decide una persona, como antes (MOD-04).

En local y en la CI no hay Vercel: el mismo analizador corre en un proceso aparte, sin variables de entorno y con los permisos de Node cerrados a su carpeta.

## Coste

Entra en el plan gratuito: 5.000 máquinas y 5 horas de CPU al mes, y 10 a la vez. Un análisis usa unos segundos. Al agotar el cupo, Vercel deja de crear máquinas y no cobra; las subidas esperarían en la cola. Para protegerlo hay un tope de 40 subidas al día por creador y 4 análisis a la vez. Cifras de la documentación de Vercel a 30/12/2026.

## Lo que no cubre

- Las imágenes, los vídeos y las demos se siguen comprobando en la web (tipo, tamaño y cabecera). La demo no se ejecuta en la ficha (SEC-02).
- Al revisar, Admin vuelve a analizar en la web el ZIP final, que ya ha pasado por el entorno aislado.
- No hay antivirus. El análisis busca patrones peligrosos y formato incorrecto; la revisión humana sigue siendo necesaria.
- Los paquetes subidos antes de este cambio no se vuelven a analizar.

## Alternativas descartadas

- **Un proceso aparte en la misma función de Vercel:** comparte máquina y red con la web.
- **Un servidor propio con contenedores:** otro proveedor que pagar y mantener.
- **Funciones de Supabase:** no permiten cortar la red y su límite de CPU es de 2 segundos.
