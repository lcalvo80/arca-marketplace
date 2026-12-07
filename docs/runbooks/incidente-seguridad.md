# Runbook — Incidente de seguridad

Úsalo si sospechas que alguien ha accedido a lo que no debía: una clave filtrada, un artefacto malicioso publicado, datos de usuarios expuestos o una cuenta de admin comprometida.

**Regla:** primero contener, luego investigar. Apunta la hora de cada paso.

## 1. Contener (primeros 30 minutos)

| Si…                                                              | Haz…                                                                                                                                                          |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Se ha filtrado una clave (Stripe, Supabase, Resend, Upstash)     | Rótala en el panel del servicio, pon la nueva en Vercel y **vuelve a desplegar**. Una clave de Stripe se puede revocar al momento en _Developers → API keys_. |
| Un artefacto publicado es malicioso                              | Desde `/admin/reportes` o la revisión en `/admin`, archívalo o recházalo. La vista previa está aislada, pero el paquete se puede descargar.                   |
| Una cuenta está comprometida                                     | `/admin/usuarios` → márcala como **bloqueada**. En Supabase → _Authentication → Users_ cierra sus sesiones.                                                   |
| La web en sí está comprometida                                   | [Rollback](rollback.md) al último despliegue sano y, si hace falta, pausa el proyecto en Vercel.                                                              |
| El secreto de una variable `NEXT_PUBLIC_…` contiene algo privado | Esas variables son públicas por diseño: trata su contenido como filtrado y rota lo que sea.                                                                   |

## 2. Investigar

- `/admin/auditoria`: qué cambió, quién y cuándo.
- Logs de Vercel y de Supabase (_Logs → API / Auth_) del intervalo afectado.
- Stripe → _Developers → Logs_ si hay pagos raros.
- GitHub: el escaneo de secretos (`security` en CI) y las alertas de Dependabot.

## 3. Datos personales (RGPD)

Si se han expuesto datos personales (emails, pedidos), la ley obliga a **notificarlo a la AEPD en un máximo de 72 horas** desde que se conoce, y a los afectados si el riesgo es alto. Hazlo con asesoría legal. Guarda la cronología de este runbook como prueba.

## 4. Cerrar

1. Arregla la causa con un PR normal (rama → `dev` → `main`).
2. Escribe qué pasó, el impacto y qué se ha cambiado para que no se repita.
3. Revisa si hay que añadir una prueba (RLS, E2E) que lo habría detectado.
