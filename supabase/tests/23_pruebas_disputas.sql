-- SUP-05: pruebas de las disputas (ficha, datos para el borrador y envío único por finanzas).
begin;

insert into auth.users (id, email, raw_user_meta_data) values
  ('a2300000-0000-4000-a000-000000000001', 'disp-vende@example.com', '{}'),
  ('a2300000-0000-4000-a000-000000000002', 'disp-compra@example.com', '{}'),
  ('a2300000-0000-4000-a000-000000000003', 'disp-finanzas@example.com', '{}');
update public.profiles set role = 'creator', creator_since = now() - interval '200 days', stripe_account_id = 'acct_Disp1',
       charges_enabled = true, payouts_enabled = true
 where id = 'a2300000-0000-4000-a000-000000000001';
insert into public.staff_roles (user_id, role) values ('a2300000-0000-4000-a000-000000000003', 'finance');
insert into public.artifacts (id, creator_id, slug, title, price_cents, status, published_at) values
  ('b2300000-0000-4000-a000-000000000001', 'a2300000-0000-4000-a000-000000000001', 'disp-uno', 'Disputa uno', 900, 'approved', now());
insert into public.artifact_versions (id, artifact_id, version, file_path, file_size, sha256) values
  ('d2300000-0000-4000-a000-000000000001', 'b2300000-0000-4000-a000-000000000001', '1.0.0',
   'a2300000-0000-4000-a000-000000000001/x/a.zip', 10, repeat('a', 64));
insert into public.orders (id, buyer_id, artifact_id, amount_cents, platform_fee_cents, platform_fee_bps,
                           stripe_checkout_session_id, terms_version, refunds_version, consented_at,
                           withdrawal_waiver_accepted_at) values
  ('c2300000-0000-4000-a000-000000000001', 'a2300000-0000-4000-a000-000000000002', 'b2300000-0000-4000-a000-000000000001',
   900, 180, 2000, 'cs_disp1', 'terminos@2026-12-07', 'reembolsos@2026-12-07', now(), now());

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

select * from public.stripe_checkout_completed('c2300000-0000-4000-a000-000000000001', 'cs_disp1', 'pi_disp1', 900, 156);
insert into public.downloads (user_id, artifact_version_id) values
  ('a2300000-0000-4000-a000-000000000002', 'd2300000-0000-4000-a000-000000000001');

-- ---------- El webhook abre la disputa y su ficha ----------
select pg_temp.as_server();
select public.stripe_dispute_opened('pi_disp1', 'dp_disp1', 900, now() + interval '7 days');
select pg_temp.check(public.dispute_case_open('dp_disp1', 'pi_disp1', 900, now() + interval '7 days'),
  'la ficha se abre para un pago conocido');
select pg_temp.check(public.dispute_case_open('dp_disp1', 'pi_disp1', 900, null),
  'repetir el aviso no falla');
select pg_temp.check(not public.dispute_case_open('dp_otro', 'pi_desconocido', 100),
  'sin pedido no hay ficha');
reset role;
select pg_temp.check((select count(*) = 1 and bool_and(status = 'open' and due_by is not null)
                        from public.dispute_cases where dispute_id = 'dp_disp1'),
  'una sola ficha, sin borrador y con la fecha límite (la repetición sin fecha no la borra)');

-- ---------- Datos para redactar las pruebas ----------
select pg_temp.as_server();
create temp table facts as select public.dispute_facts('dp_disp1') as f;
reset role;
select pg_temp.check((select f->>'artifact_title' = 'Disputa uno'
                             and f->>'buyer_email' = 'disp-compra@example.com'
                             and f->>'terms_version' = 'terminos@2026-12-07'
                             and f->>'waiver_accepted_at' is not null
                             and jsonb_array_length(f->'downloads') = 1
                             and f->'downloads'->0->>'version' = '1.0.0'
                             and jsonb_array_length(f->'refund_requests') = 0
                        from facts),
  'producto, correo, textos aceptados y descargas del pedido');

-- ---------- Borrador guardado o fallido ----------
select pg_temp.as_server();
select public.dispute_case_prepared('dp_disp1', 'Stripe no responde');
reset role;
select pg_temp.check((select status = 'draft_failed' and error = 'Stripe no responde' and prepared_at is null
                        from public.dispute_cases where dispute_id = 'dp_disp1'), 'el fallo queda anotado');
select pg_temp.as_server();
select public.dispute_case_prepared('dp_disp1');
reset role;
select pg_temp.check((select status = 'draft' and error is null and prepared_at is not null
                        from public.dispute_cases where dispute_id = 'dp_disp1'), 'el borrador queda listo');

-- ---------- Finanzas la ve y la envía una sola vez ----------
select pg_temp.as_user('a2300000-0000-4000-a000-000000000003');
select pg_temp.check((select count(*) = 1 and bool_and(status = 'draft' and facts->>'order_id' = 'c2300000-0000-4000-a000-000000000001')
                        from public.admin_disputes(true) where dispute_id = 'dp_disp1'),
  'finanzas ve la disputa pendiente con sus datos');
select pg_temp.check(public.admin_dispute_to_submit('dp_disp1')->>'dispute_id' = 'dp_disp1',
  'antes de enviar recibe los datos');
select public.admin_dispute_submitted('dp_disp1');
reset role;
select pg_temp.check((select status = 'submitted' and submitted_by = 'a2300000-0000-4000-a000-000000000003'
                        from public.dispute_cases where dispute_id = 'dp_disp1'), 'enviada y por quién');
select pg_temp.check(exists (select 1 from public.audit_log where action = 'order.dispute_evidence_submitted'
                                and entity_id = 'c2300000-0000-4000-a000-000000000001'),
  'el envío queda en la auditoría');
do $$ begin
  perform pg_temp.as_user('a2300000-0000-4000-a000-000000000003');
  perform public.admin_dispute_to_submit('dp_disp1');
  raise exception 'FALLO: no se envía dos veces';
exception when no_data_found then null; end $$;
reset role;

-- Un borrador tardío no pisa lo ya enviado.
select pg_temp.as_server();
select public.dispute_case_prepared('dp_disp1');
reset role;
select pg_temp.check((select status = 'submitted' from public.dispute_cases where dispute_id = 'dp_disp1'),
  'lo enviado no vuelve a borrador');

-- ---------- Resolución ----------
select pg_temp.as_server();
select public.dispute_case_closed('dp_disp1', true);
reset role;
select pg_temp.check((select status = 'won' from public.dispute_cases where dispute_id = 'dp_disp1'), 'ganada');
select pg_temp.as_user('a2300000-0000-4000-a000-000000000003');
select pg_temp.check((select count(*) = 0 from public.admin_disputes(true)), 'ya no está entre las pendientes');
select pg_temp.check((select count(*) = 1 from public.admin_disputes(false)), 'sigue en el historial');
reset role;

-- ---------- Permisos ----------
do $$ begin
  perform pg_temp.as_user('a2300000-0000-4000-a000-000000000002');
  perform public.admin_disputes(true);
  raise exception 'FALLO: solo finanzas ve las disputas';
exception when insufficient_privilege then null; end $$;
reset role;
do $$ begin
  set local role authenticated;
  perform public.dispute_facts('dp_disp1');
  raise exception 'FALLO: los datos de la disputa son solo del servidor';
exception when insufficient_privilege then null; end $$;
reset role;
do $$ begin
  set local role authenticated;
  perform 1 from public.dispute_cases;
  raise exception 'FALLO: la tabla no se lee directamente';
exception when insufficient_privilege then null; end $$;

rollback;
