-- Fase 7: preferencias de correo, bienvenida única, avisos de versión y resumen semanal.
begin;

insert into auth.users (id, email, raw_user_meta_data) values
  ('d1000000-0000-4000-a000-000000000001', 'crea@example.com', '{}'),
  ('d1000000-0000-4000-a000-000000000002', 'compra@example.com', '{}'),
  ('d1000000-0000-4000-a000-000000000003', 'bloqueado@example.com', '{}'),
  ('d1000000-0000-4000-a000-000000000004', 'callado@example.com', '{}');
update public.profiles set role = 'creator', display_name = 'Crea'
  where id in ('d1000000-0000-4000-a000-000000000001', 'd1000000-0000-4000-a000-000000000004');
update public.profiles set blocked_at = now() where id = 'd1000000-0000-4000-a000-000000000003';
insert into public.artifacts (id, creator_id, slug, title, price_cents, status, published_at) values
  ('e1000000-0000-4000-a000-000000000001', 'd1000000-0000-4000-a000-000000000001', 'con-aviso', 'Con aviso', 500, 'approved', now()),
  ('e1000000-0000-4000-a000-000000000002', 'd1000000-0000-4000-a000-000000000004', 'del-callado', 'Del callado', 500, 'approved', now());
insert into public.version_alerts (user_id, artifact_id) values
  ('d1000000-0000-4000-a000-000000000002', 'e1000000-0000-4000-a000-000000000001'),
  ('d1000000-0000-4000-a000-000000000003', 'e1000000-0000-4000-a000-000000000001');
insert into public.orders (buyer_id, artifact_id, amount_cents, currency, tax_cents, platform_fee_cents, status) values
  ('d1000000-0000-4000-a000-000000000002', 'e1000000-0000-4000-a000-000000000001', 500, 'EUR', 87, 50, 'paid'),
  ('d1000000-0000-4000-a000-000000000002', 'e1000000-0000-4000-a000-000000000001', 500, 'EUR', 0, 50, 'pending'),
  ('d1000000-0000-4000-a000-000000000002', 'e1000000-0000-4000-a000-000000000002', 500, 'EUR', 0, 50, 'paid');

create function pg_temp.as_user(uid uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
end;
$$;
create function pg_temp.check(ok boolean, msg text) returns void language plpgsql as $$
begin
  if not coalesce(ok, false) then raise exception 'FALLO: %', msg; end if;
end;
$$;

-- ---------- Funciones solo para el servidor ----------
select pg_temp.as_user('d1000000-0000-4000-a000-000000000002');
do $$ begin
  perform public.claim_welcome_email(auth.uid());
  raise exception 'FALLO: un usuario no marca su bienvenida';
exception when insufficient_privilege then null; end $$;
do $$ begin
  perform * from public.version_alert_recipients('e1000000-0000-4000-a000-000000000001');
  raise exception 'FALLO: un usuario no lee correos ajenos';
exception when insufficient_privilege then null; end $$;
do $$ begin
  perform * from public.weekly_creator_summaries(now() - interval '7 days');
  raise exception 'FALLO: un usuario no lee resúmenes';
exception when insufficient_privilege then null; end $$;

-- ---------- Preferencias ----------
insert into public.email_prefs (user_id, weekly_summary) values (auth.uid(), false);
do $$ begin
  update public.email_prefs set welcome_sent_at = now();
  raise exception 'FALLO: el usuario no toca la marca de bienvenida';
exception when insufficient_privilege then null; end $$;
do $$ begin
  insert into public.email_prefs (user_id) values ('d1000000-0000-4000-a000-000000000001');
  raise exception 'FALLO: no se crean preferencias ajenas';
exception when insufficient_privilege then null; end $$;
update public.email_prefs set weekly_summary = true;
select pg_temp.check((select weekly_summary from public.email_prefs), 'cambia su preferencia');
reset role;
select pg_temp.as_user('d1000000-0000-4000-a000-000000000004');
select pg_temp.check((select count(*) from public.email_prefs) = 0, 'no ve preferencias ajenas');
insert into public.email_prefs (user_id, weekly_summary) values (auth.uid(), false);
reset role;

-- ---------- Bienvenida una sola vez ----------
set local role service_role;
select pg_temp.check(public.claim_welcome_email('d1000000-0000-4000-a000-000000000001'), 'primera bienvenida');
select pg_temp.check(not public.claim_welcome_email('d1000000-0000-4000-a000-000000000001'), 'no se repite');
select pg_temp.check(public.claim_welcome_email('d1000000-0000-4000-a000-000000000002'), 'con preferencias previas');
select pg_temp.check(not public.claim_welcome_email('d1000000-0000-4000-a000-000000000002'), 'tampoco se repite');

-- ---------- Avisos de versión ----------
select pg_temp.check(
  (select array_agg(email) from public.version_alert_recipients('e1000000-0000-4000-a000-000000000001'))
    = array['compra@example.com'],
  'solo quien pidió aviso y no está bloqueado');

-- ---------- Resumen semanal ----------
select pg_temp.check((select count(*) from public.weekly_creator_summaries(now() - interval '7 days')) = 1,
  'solo creadores con actividad y el resumen activado');
select pg_temp.check(
  (select sales = 1 and net_by_currency = '{"EUR": 363}'::jsonb and reviews = 0 and email = 'crea@example.com' and name = 'Crea'
     from public.weekly_creator_summaries(now() - interval '7 days')),
  'ventas pagadas y neto tras IVA y comisión');
select pg_temp.check((select count(*) from public.weekly_creator_summaries(now() + interval '1 day')) = 0,
  'nada fuera del periodo');
reset role;

rollback;
