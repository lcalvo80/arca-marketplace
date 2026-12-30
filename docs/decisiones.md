# Registro de decisiones

Decisiones técnicas y de producto, con la más reciente arriba. Cada una lleva fecha y motivo.

Las decisiones anteriores al 30/12/2026 están en los [ADR](decisiones/) (0001 a 0010) y no se copian aquí. Si una decisión nueva necesita más detalle, se crea su ADR y se enlaza desde este registro.

## Plantilla

```markdown
## AAAA-MM-DD · Título

- **Contexto:** qué pasaba y por qué había que decidir.
- **Decisión:** qué se ha decidido.
- **Motivo:** por qué esta opción y no otra.
- **Consecuencias:** qué cambia a partir de ahora.
```

## 2026-12-30 · Análisis de paquetes en una máquina aislada

- **Contexto:** la propia web abría los ZIP de los creadores, y una cuenta creadora podía registrar una versión sin análisis llamando a la API de Supabase.
- **Decisión:** los paquetes entran en cuarentena y se analizan en Vercel Sandbox, sin red ni claves. Solo el servidor crea versiones ([ADR 0011](decisiones/0011-analisis-aislado.md)).
- **Motivo:** lo exige MOD-01, y el plan gratuito de Vercel lo cubre.
- **Consecuencias:** el resultado tarda unos segundos. Si se agota el cupo mensual, los análisis esperan y nada se aprueba solo.

## 2026-12-30 · Precio mínimo de 2 €

- **Contexto:** se podía vender desde 1 €, pero por debajo de 1,66 € la comisión no cubre lo que cobra Stripe.
- **Decisión:** el mínimo sube a 2 €. Lo gratuito y lo ya publicado no cambian.
- **Motivo:** no perder dinero en cada venta. El responsable encargó resolver los hallazgos de la auditoría; la cifra es propuesta del agente.
- **Consecuencias:** se comprueba en el formulario y en la base de datos. El responsable puede cambiar la cifra.

## 2026-12-30 · Categorías de las especificaciones

- **Contexto:** `docs/funcionalidades/` necesita un archivo por categoría y el responsable delegó la elección en el agente.
- **Decisión:** once categorías, una por cada área funcional de la especificación V2.0 ([lista](funcionalidades/README.md)).
- **Motivo:** así cada requisito mantiene su identificador y no se crea otra clasificación distinta.
- **Consecuencias:** las áreas transversales no tienen archivo propio. El responsable puede cambiar la lista.

## 2026-12-30 · Estructura de documentación

- **Contexto:** el repositorio ya tenía especificación, ADR, runbooks y una lista de tareas, pero no una entrada breve con la visión, el estado y las novedades.
- **Decisión:** se crean `vision-y-alcance.md`, `decisiones.md`, `estado.md`, `novedades.md`, `glosario.md` y la carpeta `funcionalidades/`, y se añade el flujo de trabajo a `CLAUDE.md`.
- **Motivo:** el responsable pidió una estructura fija de documentación y trabajo dentro del repositorio.
- **Consecuencias:** los documentos nuevos resumen y enlazan. El detalle sigue en su sitio: tareas en [pendientes.md](pendientes.md), decisiones extensas en los [ADR](decisiones/) y cambios por versión en el [CHANGELOG](../CHANGELOG.md). Al terminar cada tarea hay que actualizar también `estado.md` y `novedades.md`.
