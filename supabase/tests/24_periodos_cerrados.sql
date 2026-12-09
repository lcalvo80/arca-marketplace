-- PAY-03: periodos contables cerrados (cierre en orden, foto de saldos y sin asientos en meses cerrados).
begin;

insert into auth.users (id, email, raw_user_meta_data) values
  ('a2400000-0000-4000-a000-000000000001', 'per-creador@example.com', '{}'),
  ('a2400000-0000-4000-a000-000000000002', 'per-finanzas@example.com', '{}'),
  ('a2400000-0000-4000-a000-000000000003', 'per-finanzas2@example.com', '{}'),
  ('a2400000-0000-4000-a000-000000000004', 'per-otro@example.com', '{}');
insert into public.staff_roles (user_id, role) values
  ('a2400000-0000-4000-a000-000000000002', 'finance'),
  ('a2400000-0000-4000-a000-000000000003', 'finance');

create function pg_temp.as_user(uid uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  execute 'set local role authenticated';
end;
$$;
create function pg_temp.check(ok boolean, msg text) returns void language plpgsql as $$
begin
  if not coalesce(ok, false) then raise exception 'FALLO: %', msg; end if;
end;
$$;
-- Asiento cuadrado con fecha elegida (las pruebas necesitan meses pasados).
create function pg_temp.entry(key text, at timestamptz, cents bigint) returns void language plpgsql as $$
declare
  new_id bigint;
begin
  insert into public.ledger_entries (event_key, kind, currency, memo, created_at)
  values (key, 'adjustment', 'EUR', 'prueba', at) returning id into new_id;
  insert into public.ledger_lines (entry_id, account, debit_cents, credit_cents) values
    (new_id, 'stripe_balance', cents, 0), (new_id, 'fee_revenue', 0, cents);
end;
$$;

-- Hace dos meses y el mes pasado (a mitad de mes, para no depender de la hora).
create temp table months as
  select (date_trunc('month', now() at time zone 'Europe/Madrid') - interval '2 months')::date as m2,
         (date_trunc('month', now() at time zone 'Europe/Madrid') - interval '1 month')::date as m1;
grant select on months to authenticated;
select pg_temp.entry('per:1', ((select m2 from months) + interval '14 days')::timestamp at time zone 'Europe/Madrid', 1000);
select pg_temp.entry('per:2', ((select m1 from months) + interval '14 days')::timestamp at time zone 'Europe/Madrid', 300);
select pg_temp.entry('per:3', now(), 50);
set constraints all immediate;

-- ---------- El mes que toca es el del primer asiento ----------
select pg_temp.as_user('a2400000-0000-4000-a000-000000000002');
select pg_temp.check((select period = (select m2 from months) and entries = 1 and cardinality(blockers) = 0
                        from public.admin_next_ledger_period()), 'toca cerrar el mes más antiguo, sin impedimentos');
do $$ begin
  perform public.admin_close_ledger_period((select m1 from months));
  raise exception 'FALLO: se cierra en orden';
exception when invalid_parameter_value then null; end $$;

select public.admin_close_ledger_period((select m2 from months));
select pg_temp.check((select entries = 1 and closed_by is not null
                        from public.admin_ledger_periods() where period = (select m2 from months)), 'mes cerrado');
select pg_temp.check((select (t->>'debit_cents')::bigint = 1000 and (t->>'balance_cents')::bigint = 1000
                        from public.admin_ledger_periods() p, jsonb_array_elements(p.totals) t
                       where p.period = (select m2 from months) and t->>'account' = 'stripe_balance'),
  'la foto guarda movimientos y saldo');
reset role;

-- ---------- Nada se anota con fecha de un mes cerrado, ni se reabre ----------
do $$ begin
  perform pg_temp.entry('per:tarde', ((select m2 from months) + interval '20 days')::timestamp at time zone 'Europe/Madrid', 10);
  raise exception 'FALLO: el mes cerrado no admite asientos';
exception when object_not_in_prerequisite_state then null; end $$;
do $$ begin
  delete from public.ledger_periods;
  raise exception 'FALLO: un cierre no se borra';
exception when object_not_in_prerequisite_state then null; end $$;
select pg_temp.check(exists (select 1 from public.audit_log where action = 'ledger.period_closed'),
  'el cierre queda en la auditoría');

-- ---------- Un ajuste por decidir impide cerrar el mes siguiente ----------
insert into public.ledger_adjustments (id, creator_id, amount_cents, reason, requested_by, requested_at) values
  ('e2400000-0000-4000-a000-000000000001', 'a2400000-0000-4000-a000-000000000001', 500,
   'Ajuste de prueba pendiente', 'a2400000-0000-4000-a000-000000000002',
   ((select m1 from months) + interval '10 days')::timestamp at time zone 'Europe/Madrid');
select pg_temp.as_user('a2400000-0000-4000-a000-000000000003');
select pg_temp.check((select period = (select m1 from months) and cardinality(blockers) = 1
                        from public.admin_next_ledger_period()), 'el ajuste pendiente bloquea');
do $$ begin
  perform public.admin_close_ledger_period((select m1 from months));
  raise exception 'FALLO: no se cierra con ajustes pendientes';
exception when invalid_parameter_value then null; end $$;
reset role;
update public.ledger_adjustments set approved = false, decided_by = 'a2400000-0000-4000-a000-000000000003', decided_at = now()
 where id = 'e2400000-0000-4000-a000-000000000001';

select pg_temp.as_user('a2400000-0000-4000-a000-000000000003');
select public.admin_close_ledger_period((select m1 from months));
select pg_temp.check((select (t->>'debit_cents')::bigint = 300 and (t->>'balance_cents')::bigint = 1300
                        from public.admin_ledger_periods() p, jsonb_array_elements(p.totals) t
                       where p.period = (select m1 from months) and t->>'account' = 'stripe_balance'),
  'el saldo acumula los meses anteriores');
-- El mes en curso no se cierra.
select pg_temp.check((select count(*) = 0 from public.admin_next_ledger_period()), 'el mes en curso no se puede cerrar');
do $$ begin
  perform public.admin_close_ledger_period(date_trunc('month', now() at time zone 'Europe/Madrid')::date);
  raise exception 'FALLO: el mes en curso no se cierra';
exception when invalid_parameter_value then null; end $$;
reset role;

-- El mes abierto sigue admitiendo asientos.
select pg_temp.entry('per:4', now(), 20);

-- ---------- Permisos ----------
do $$ begin
  perform pg_temp.as_user('a2400000-0000-4000-a000-000000000004');
  perform public.admin_ledger_periods();
  raise exception 'FALLO: solo finanzas ve los cierres';
exception when insufficient_privilege then null; end $$;
reset role;
do $$ begin
  perform pg_temp.as_user('a2400000-0000-4000-a000-000000000004');
  perform public.admin_close_ledger_period('2000-01-01');
  raise exception 'FALLO: solo finanzas cierra';
exception when insufficient_privilege then null; end $$;
reset role;
do $$ begin
  set local role authenticated;
  perform 1 from public.ledger_periods;
  raise exception 'FALLO: la tabla no se lee directamente';
exception when insufficient_privilege then null; end $$;

rollback;
