-- El servidor (service_role) puede leer lo que necesitan los correos, el alta de
-- cobros y la portada en la página de pago. Son las mismas columnas que piden
-- src/lib/email/notify.ts, src/lib/stripe/{webhook-deps,connect}.ts y
-- src/app/_actions/purchase.ts: si una consulta nueva usa otra tabla, añádela aquí.
begin;

set local role service_role;

-- Confirmación de compra y aviso de venta.
select o.amount_cents, o.tax_cents, o.platform_fee_cents, o.currency,
       o.withdrawal_waiver_accepted_at, o.terms_version, o.refunds_version,
       a.title, a.slug, a.creator_id
  from public.orders o join public.artifacts a on a.id = o.artifact_id limit 1;
-- Revisión de versiones y portada en la página de pago.
select id, slug, title, creator_id, status, cover_path from public.artifacts limit 1;
-- Bienvenida, cambios de permisos y alta de cobros.
select id, username, display_name, role, closed_at, stripe_account_id from public.profiles limit 1;
-- Avisos de Stripe ya procesados.
select id from public.stripe_events limit 1;

-- Solo lectura: los cambios van por funciones que comprueban las reglas.
do $$
declare
  t text;
begin
  foreach t in array array['orders', 'artifacts', 'profiles'] loop
    if has_table_privilege('service_role', 'public.' || t, 'insert')
       or has_table_privilege('service_role', 'public.' || t, 'update')
       or has_table_privilege('service_role', 'public.' || t, 'delete') then
      raise exception 'FALLO: el servidor no debe escribir directamente en %', t;
    end if;
  end loop;
end $$;

-- Funciones que llama el servidor con la clave secreta.
do $$
declare
  f text;
begin
  foreach f in array array[
    'appeal_notify_target',
    'attach_checkout_session',
    'claim_package_upload',
    'claim_welcome_email',
    'complete_package_upload',
    'create_checkout_order',
    'create_checkout_quote',
    'dispute_case_closed',
    'dispute_case_open',
    'dispute_case_prepared',
    'dispute_facts',
    'dispute_recovery',
    'email_locales',
    'escalate_overdue_tickets',
    'ledger_dispute_reversed',
    'ledger_transfer_reversed',
    'open_contact_ticket',
    'package_uploads_purged',
    'package_uploads_to_purge',
    'reconciliation_finish',
    'reconciliation_orders',
    'reconciliation_refs',
    'reconciliation_start',
    'reconciliation_stuck_orders',
    'refund_request_sent',
    'reject_package_upload',
    'report_affected_buyers',
    'report_notify_target',
    'retry_package_upload',
    'set_referrer',
    'set_stripe_account',
    'stripe_account_updated',
    'stripe_charge_refunded',
    'stripe_checkout_completed',
    'stripe_checkout_expired',
    'stripe_checkout_failed',
    'stripe_checkout_processing',
    'stripe_dispute_closed',
    'stripe_dispute_opened',
    'stripe_payout_failed',
    'submit_public_report',
    'ticket_notify_target',
    'version_alert_recipients',
    'weekly_creator_summaries'
  ] loop
    if not exists (select 1 from pg_proc p
                    where p.pronamespace = 'public'::regnamespace and p.proname = f
                      and has_function_privilege('service_role', p.oid, 'execute')) then
      raise exception 'FALLO: el servidor no puede ejecutar %', f;
    end if;
  end loop;
end $$;

reset role;
rollback;
