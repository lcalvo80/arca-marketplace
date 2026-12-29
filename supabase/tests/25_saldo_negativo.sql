-- C25: al perder una disputa se recupera la parte del creador (PAY-04, ADR 0009).
begin;

insert into auth.users (id, email, raw_user_meta_data) values
  ('a2500000-0000-4000-a000-000000000001', 'saldo-vende@example.com', '{}'),
  ('a2500000-0000-4000-a000-000000000002', 'saldo-compra@example.com', '{}');
update public.profiles set role = 'creator', creator_since = now() - interval '200 days', stripe_account_id = 'acct_Saldo1',
       charges_enabled = true, payouts_enabled = true
 where id = 'a2500000-0000-4000-a000-000000000001';
insert into public.artifacts (id, creator_id, slug, title, price_cents, status, published_at) values
  ('b2500000-0000-4000-a000-000000000001', 'a2500000-0000-4000-a000-000000000001', 'saldo-uno', 'Saldo uno', 1000, 'approved', now()),
  ('b2500000-0000-4000-a000-000000000002', 'a2500000-0000-4000-a000-000000000001', 'saldo-dos', 'Saldo dos', 1000, 'approved', now());
insert into public.orders (id, buyer_id, artifact_id, amount_cents, platform_fee_cents, platform_fee_bps) values
  ('c2500000-0000-4000-a000-000000000001', 'a2500000-0000-4000-a000-000000000002', 'b2500000-0000-4000-a000-000000000001', 1000, 200, 2000),
  ('c2500000-0000-4000-a000-000000000002', 'a2500000-0000-4000-a000-000000000002', 'b2500000-0000-4000-a000-000000000002', 1000, 200, 2000);

create function pg_temp.as_user(uid uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  execute 'set local role authenticated';
end;
$$;
create function pg_temp.as_server() returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('role', 'service_role')::text, true);
  execute 'set local role service_role';
end;
$$;
create function pg_temp.check(ok boolean, msg text) returns void language plpgsql as $$
begin
  if not coalesce(ok, false) then raise exception 'FALLO: %', msg; end if;
end;
$$;
create function pg_temp.creator_balance() returns bigint language sql as $$
  select coalesce(sum(credit_cents - debit_cents), 0)::bigint from public.ledger_lines
   where account = 'creator_payable' and creator_id = 'a2500000-0000-4000-a000-000000000001'
$$;

select pg_temp.as_server();
-- Dos ventas de 10 €: IVA 1,74 €, comisión 20 % de 8,26 € = 1,65 €, creador 6,61 €.
select * from public.stripe_checkout_completed('c2500000-0000-4000-a000-000000000001', 'cs_s1', 'pi_s1', 1000, 174);
select * from public.stripe_checkout_completed('c2500000-0000-4000-a000-000000000002', 'cs_s2', 'pi_s2', 1000, 174);
select pg_temp.check(pg_temp.creator_balance() = 0, 'tras transferir, el creador no tiene saldo pendiente en el libro');

-- ---------- Disputa abierta o ganada: nada que recuperar ----------
select pg_temp.check(public.stripe_dispute_opened('pi_s1', 'dp_s1', 1000), 'disputa abierta');
select pg_temp.check((select cents = 0 from public.dispute_recovery('dp_s1')), 'abierta: nada que recuperar');
select pg_temp.check(public.stripe_dispute_opened('pi_s2', 'dp_s2', 500), 'disputa parcial abierta');
select pg_temp.check(public.stripe_dispute_closed('pi_s2', 'dp_s2', true), 'ganada');
select pg_temp.check((select cents = 0 from public.dispute_recovery('dp_s2')), 'ganada: nada que recuperar');

-- ---------- Perdida: se recupera la parte del creador ----------
select pg_temp.check(public.stripe_dispute_closed('pi_s1', 'dp_s1', false), 'perdida');
select pg_temp.check(pg_temp.creator_balance() = -661, 'el libro dice que el creador debe su parte');
select pg_temp.check((select order_id = 'c2500000-0000-4000-a000-000000000001' and cents = 661
                        from public.dispute_recovery('dp_s1')), 'hay que recuperar 6,61 €');
select pg_temp.check(public.ledger_dispute_reversed('dp_s1', 661), 'recuperado');
select pg_temp.check(not public.ledger_dispute_reversed('dp_s1', 661), 'aviso repetido: no se anota dos veces');
select pg_temp.check(pg_temp.creator_balance() = 0, 'tras recuperar, el creador ya no debe nada en el libro');
select pg_temp.check((select cents = 0 from public.dispute_recovery('dp_s1')), 'ya recuperada: nada más');
reset role; -- comprobar y preparar datos no es tarea del servidor
select pg_temp.check((select count(*) = 1 from public.audit_log where action = 'order.dispute_recovered'
                        and entity_id = 'c2500000-0000-4000-a000-000000000001'), 'queda en la auditoría');

-- ---------- Disputa parcial perdida: parte proporcional ----------
update public.orders set status = 'paid' where id = 'c2500000-0000-4000-a000-000000000002';
select pg_temp.as_server();
select pg_temp.check(public.stripe_dispute_opened('pi_s2', 'dp_s3', 500), 'otra disputa parcial');
select pg_temp.check(public.stripe_dispute_closed('pi_s2', 'dp_s3', false), 'perdida');
select pg_temp.check((select cents = 330 from public.dispute_recovery('dp_s3')), 'la mitad de 6,61 € (redondeo a la baja)');

-- ---------- Errores y permisos ----------
select pg_temp.check(not public.ledger_dispute_reversed('dp_s3', 0), 'cero: no se anota');
do $$ begin
  perform * from public.dispute_recovery('dp_no_existe');
  raise exception 'FALLO: disputa desconocida aceptada';
exception when sqlstate 'P0002' then null;
end $$;

select pg_temp.as_user('a2500000-0000-4000-a000-000000000001');
do $$ begin
  perform * from public.dispute_recovery('dp_s1');
  raise exception 'FALLO: un usuario consulta la recuperación';
exception when insufficient_privilege then null;
end $$;
do $$ begin
  perform public.ledger_dispute_reversed('dp_s3', 1);
  raise exception 'FALLO: un usuario anota en el libro';
exception when insufficient_privilege then null;
end $$;

rollback;
