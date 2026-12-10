# Glivik · Instrucciones para agentes

@AGENTS.md

- Documento de desarrollo: `docs/producto/especificacion-lanzamiento-v2.md` (V2.0, manda sobre `docs/SPEC.md`; ver ADR 0008). Plan y brechas por requisito: `docs/pendientes.md`. Cita el ID del requisito (CAT-04, PKG-02…) en ramas, commits y PR.
- Documentación, commits y textos en español. El responsable no es programador: explica en lenguaje sencillo y cierra cada tarea con un resumen ejecutivo de 5 líneas como máximo.
- Flujo obligatorio: rama desde `dev` → PR a `dev` → CI en verde → squash merge → borrar rama. Ver `CONTRIBUTING.md`.
- **Nunca** fusiones en `main` ni abras el PR `dev → main` sin la orden expresa «publica en producción».
- Nunca escribas secretos en el código ni en commits; pídelos y van a variables de entorno.
- Antes de dar algo por terminado: `pnpm lint`, `pnpm format:check`, `pnpm typecheck`, `pnpm test`, `pnpm build`.
- Next.js 16 con `cacheComponents`: lee `node_modules/next/dist/docs/` antes de escribir código de Next (p. ej. `middleware` ahora es `proxy`).
- Importes siempre en céntimos (enteros). Comisiones en puntos básicos (`src/lib/fees.ts`).
- El HTML de los creadores es código no confiable. La ficha no lo ejecuta (SEC-02): solo imágenes y vídeo. La vista previa aislada del ADR 0004 queda apagada salvo `LIVE_PREVIEW_ENABLED=1` tras un análisis de amenazas aprobado.
- Las decisiones D01–D07 de la V2.0 son del responsable. Las ya tomadas están en `docs/decisiones/0009-decisiones-responsable.md`; las que siguen abiertas no se programan como resueltas y van detrás de interruptores.
