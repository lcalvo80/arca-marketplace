# Arca · Instrucciones para agentes

@AGENTS.md

- Especificación y plan por fases: `docs/SPEC.md`. Trabaja fase a fase.
- Documentación, commits y textos en español. El responsable no es programador: explica en lenguaje sencillo y cierra cada tarea con un resumen ejecutivo de 5 líneas como máximo.
- Flujo obligatorio: rama desde `dev` → PR a `dev` → CI en verde → squash merge → borrar rama. Ver `CONTRIBUTING.md`.
- **Nunca** fusiones en `main` ni abras el PR `dev → main` sin la orden expresa «publica en producción».
- Nunca escribas secretos en el código ni en commits; pídelos y van a variables de entorno.
- Antes de dar algo por terminado: `pnpm lint`, `pnpm format:check`, `pnpm typecheck`, `pnpm test`, `pnpm build`.
- Next.js 16 con `cacheComponents`: lee `node_modules/next/dist/docs/` antes de escribir código de Next (p. ej. `middleware` ahora es `proxy`).
- Importes siempre en céntimos (enteros). Comisiones en puntos básicos (`src/lib/fees.ts`).
- El HTML de los creadores es código no confiable: solo se muestra desde un dominio separado y en `<iframe sandbox="allow-scripts">`. Mientras no haya dominio, se aplica la solución provisional de `docs/decisiones/0004-vista-previa-aislada.md`.
