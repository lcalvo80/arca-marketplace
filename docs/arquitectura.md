# Arquitectura de Glivik

Resumen de cómo encajan las piezas. Los motivos de cada elección están en las [decisiones (ADR)](decisiones/).

## Vista general

```mermaid
flowchart LR
  subgraph Navegador
    U[Comprador / creador / admin]
  end

  subgraph Vercel
    P["Proxy (src/proxy.ts)<br/>idioma · sesión · acceso por rol"]
    APP["Next.js App Router<br/>páginas /es y /en"]
    SA["Acciones de servidor<br/>login · compra · subida · descarga"]
    API["Rutas API<br/>/api/search · /api/health"]
    WH["/api/webhooks/stripe"]
    CRON["/api/cron/*<br/>(Vercel Schedules: resumen semanal,<br/>soporte y subidas cada hora, conciliación diaria)"]
    BOX["Vercel Sandbox<br/>analiza cada paquete, sin red ni claves"]
    PRE["/preview<br/>HTML de creadores en sandbox"]
  end

  subgraph Supabase
    AUTH[Auth<br/>enlace mágico · Google · GitHub]
    DB[(Postgres + RLS)]
    ST[(Storage<br/>paquetes · demos · imágenes)]
  end

  STRIPE[Stripe Checkout + Connect]
  RESEND[Resend<br/>correos]
  UPSTASH[(Upstash Redis<br/>límite de peticiones)]

  U --> P --> APP
  APP --> SA
  APP --> PRE
  SA --> DB
  SA --> AUTH
  SA -- URL firmada --> ST
  SA --> BOX
  CRON --> BOX
  U -- sube / descarga con URL firmada --> ST
  SA -- crea pago --> STRIPE
  U -- paga --> STRIPE
  STRIPE -- eventos firmados --> WH --> DB
  SA --> UPSTASH
  WH --> UPSTASH
  CRON --> DB
  CRON --> RESEND
  WH --> RESEND
  API --> DB
```

## Piezas

| Pieza                | Dónde                                                 | Qué hace                                                                                                                                                                                      |
| -------------------- | ----------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Proxy                | `src/proxy.ts`, `src/lib/supabase/proxy.ts`           | Pone el idioma a las URL sin él, refresca la sesión y manda al login (o fuera) según el rol.                                                                                                  |
| Páginas              | `src/app/[locale]/`                                   | Catálogo, ficha, perfil, compra, biblioteca, panel del creador y admin. Casi todo estático con datos cacheados (`cacheComponents`).                                                           |
| Acciones de servidor | `src/app/_actions/`, `src/app/[locale]/**/actions.ts` | Todo lo que escribe: login, compra, valoraciones, subidas, moderación. Validan con Zod y respetan el límite de peticiones.                                                                    |
| Base de datos        | `supabase/migrations/`                                | Tablas, RLS (cada usuario solo ve lo suyo) y funciones que hacen las operaciones delicadas en una transacción (pedidos, descargas, reembolsos). Pruebas en `supabase/tests/`.                 |
| Archivos             | Supabase Storage                                      | Paquetes privados (se descargan con URL firmada de 5 min), demos y portadas.                                                                                                                  |
| Análisis de paquetes | `src/lib/scanner/`, `scripts/analizador.mjs`          | Los ZIP entran en cuarentena y se analizan en una máquina desechable, sin red ni claves ([ADR 0011](decisiones/0011-analisis-aislado.md)). Solo el servidor crea versiones.                   |
| Vista previa         | `/preview`                                            | El HTML de los creadores, aislado con CSP `sandbox` dentro de un `iframe` ([ADR 0004](decisiones/0004-vista-previa-aislada.md)).                                                              |
| Pagos                | `src/lib/stripe/`, `/api/webhooks/stripe`             | Stripe Checkout con cargo hacia el creador (Connect). El webhook confirma, reembolsa y registra cada evento una sola vez ([ADR 0005](decisiones/0005-iva-y-comision.md)). Apagado sin claves. |
| Correos              | `src/lib/email/`                                      | Resend + React Email. Apagados sin claves.                                                                                                                                                    |
| Idiomas              | `messages/`, `src/i18n/`                              | next-intl, `/es` y `/en` ([ADR 0006](decisiones/0006-idiomas.md)).                                                                                                                            |
| Seguridad            | `src/lib/security/`                                   | Cabeceras (CSP, HSTS…) y límite de peticiones ([ADR 0007](decisiones/0007-cabeceras-y-limites.md)).                                                                                           |

## Flujo de una compra

```mermaid
sequenceDiagram
  actor C as Comprador
  participant A as Glivik (acción de servidor)
  participant DB as Supabase
  participant S as Stripe
  participant W as Webhook de Glivik

  C->>A: «Comprar» (acepta la renuncia al desistimiento)
  A->>DB: create_checkout_order (pedido pendiente)
  A->>S: crea la sesión de Checkout
  A-->>C: redirige a Stripe
  C->>S: paga
  S->>W: checkout.session.completed (firmado)
  W->>DB: marca pagado, da acceso, fija comisión
  W->>S: recupera IVA + ajuste de comisión del creador
  C->>A: vuelve a /pedidos/<id> y descarga desde la biblioteca
```

## Entornos

`main` → producción, `dev` → staging, cada PR → preview. Detalle en [entornos.md](entornos.md).
