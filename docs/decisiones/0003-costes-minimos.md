# ADR 0003 — Costes mínimos en el MVP

- **Estado:** Aceptada
- **Fecha:** 2026-12-06
- **Decidido por:** responsable del producto

## Contexto

Hasta que Glivik tenga ingresos, el objetivo es gastar lo mínimo. Se descarta GitHub Pro y Stripe se configura más adelante.

## Decisión

Usar solo planes gratuitos mientras sea posible:

| Servicio                         | Plan                                     | Límites que importan                                                                              |
| -------------------------------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------- |
| GitHub                           | Free (repositorio privado)               | Sin protección de ramas (rulesets) ni code scanning en privados.                                  |
| Vercel                           | Hobby                                    | Ver «Riesgo» abajo.                                                                               |
| Supabase                         | Free                                     | 2 proyectos activos; un proyecto sin actividad durante una semana se pausa y hay que reactivarlo. |
| Stripe                           | Sin cuota fija; comisión por transacción | Se configura en la Fase 5.                                                                        |
| Resend, Sentry, PostHog, Upstash | Gratuitos                                | Cuotas mensuales de uso, de sobra para el MVP.                                                    |
| Dominio                          | Ninguno de momento                       | Se usan los dominios `*.vercel.app`.                                                              |

## Qué sustituye a lo que no tenemos

- **Protección de ramas:** el flujo `branch-guard.yml` comprueba cada commit que llega a `main` o `dev` y marca el CI en rojo si no viene de un PR fusionado. No impide el push, pero lo hace visible al momento. La regla de trabajo sigue siendo la de `CONTRIBUTING.md`: todo entra por PR.
- **Code scanning:** CodeQL se ejecuta igual, guarda el informe SARIF como artefacto del job y falla si encuentra problemas.
- **Aprobación de `dev → main`:** la da el responsable fusionando el PR él mismo; el agente nunca lo fusiona.

## Riesgo

- Las condiciones de Vercel Hobby lo limitan a uso personal y no comercial. Antes del lanzamiento público con cobros habrá que revisar las condiciones vigentes y, si sigue siendo así, pasar a Vercel Pro o a otro alojamiento. **Bloqueante para la Fase 8, no antes.**
- Sin protección real de ramas, un push directo por error llega a producción. `branch-guard.yml` lo detecta y el runbook de rollback lo deshace.

## Cuándo revisar esta decisión

Al preparar la salida a producción (Fase 8) o si alguno de los límites gratuitos bloquea el trabajo.
