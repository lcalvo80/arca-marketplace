-- Hallazgos de la auditoría del 30/12/2026 que se cierran en la base de datos:
-- B-01 (archivos aprobados), B-02 (enlace de Claude), B-03 (devoluciones),
-- B-04 (pedidos) y B-07 (precio mínimo). B-09 está en 01, 08 y 27.
begin;

insert into auth.users (id, email, raw_user_meta_data) values
  ('34000000-0000-4000-a000-000000000001', 'aud-vende@example.com', '{}'),
  ('34000000-0000-4000-a000-000000000002', 'aud-compra@example.com', '{}'),
  ('34000000-0000-4000-a000-000000000003', 'aud-finanzas@example.com', '{}'),
  ('34000000-0000-4000-a000-000000000004', 'aud-otra-creadora@example.com', '{}');
update public.profiles set role = 'creator', creator_since = now() - interval '200 days', creator_agreement_at = now()
 where id in ('34000000-0000-4000-a000-000000000001', '34000000-0000-4000-a000-000000000004');
insert into public.staff_roles (user_id, role) values ('34000000-0000-4000-a000-000000000003', 'finance');

insert into public.artifacts (id, creator_id, slug, title, price_cents, status, published_at, claude_share_url, cover_path, demo_path) values
  ('34a00000-0000-4000-a000-000000000001', '34000000-0000-4000-a000-000000000001', 'aud-pago', 'De pago', 900, 'approved', now(),
   'https://claude.ai/pago', '34000000-0000-4000-a000-000000000001/a1/portada.png', '34000000-0000-4000-a000-000000000001/a1/demo.html'),
  ('34a00000-0000-4000-a000-000000000002', '34000000-0000-4000-a000-000000000001', 'aud-gratis', 'Gratis', 0, 'approved', now(),
   'https://claude.ai/gratis', null, null),
  ('34a00000-0000-4000-a000-000000000003', '34000000-0000-4000-a000-000000000001', 'aud-borrador', 'Borrador', 0, 'draft', null,
   'https://claude.ai/borrador', '34000000-0000-4000-a000-000000000001/a3/portada.png', null);
insert into public.artifact_versions (artifact_id, version, file_path, file_size, sha256, review_status) values
  ('34a00000-0000-4000-a000-000000000001', '1.0.0', '34000000-0000-4000-a000-000000000001/a1/v1.zip', 10, repeat('a', 64), 'approved'),
  ('34a00000-0000-4000-a000-000000000003', '1.0.0', '34000000-0000-4000-a000-000000000001/a3/v1.zip', 10, repeat('b', 64), 'pending');
insert into storage.objects (bucket_id, name) values
  ('artifact-files', '34000000-0000-4000-a000-000000000001/a1/v1.zip'),
  ('artifact-files', '34000000-0000-4000-a000-000000000001/a3/v1.zip'),
  ('artifact-files', '34000000-0000-4000-a000-000000000001/a1/suelto.zip'),
  ('artifact-media', '34000000-0000-4000-a000-000000000001/a1/portada.png'),
  ('artifact-media', '34000000-0000-4000-a000-000000000001/a1/captura.png'),
  ('artifact-media', '34000000-0000-4000-a000-000000000001/a1/sustituida.png'),
  ('artifact-media', '34000000-0000-4000-a000-000000000001/a3/portada.png'),
  ('artifact-demos', '34000000-0000-4000-a000-000000000001/a1/demo.html');
insert into public.artifact_media (artifact_id, type, path)
values ('34a00000-0000-4000-a000-000000000001', 'image', '34000000-0000-4000-a000-000000000001/a1/captura.png');
insert into public.orders (id, buyer_id, artifact_id, amount_cents, platform_fee_cents, platform_fee_bps, withdrawal_waiver_accepted_at) values
  ('34f00000-0000-4000-a000-000000000001', '34000000-0000-4000-a000-000000000002', '34a00000-0000-4000-a000-000000000001', 900, 180, 2000, now());

create function pg_temp.as_user(uid uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  execute 'set local role authenticated';
end;
$$;
create function pg_temp.as_anon() returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', '{"role": "anon"}', true);
  execute 'set local role anon';
end;
$$;
create function pg_temp.as_server() returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', '{"role": "service_role"}', true);
  execute 'set local role service_role';
end;
$$;
create function pg_temp.check(ok boolean, msg text) returns void language plpgsql as $$
begin
  if not coalesce(ok, false) then raise exception 'FALLO: %', msg; end if;
end;
$$;
create function pg_temp.fails(q text, state text, msg text) returns void language plpgsql as $$
begin
  begin
    execute q;
  exception when others then
    if sqlstate = state then return; end if;
    raise exception 'FALLO: % (esperaba %, salió % %)', msg, state, sqlstate, sqlerrm;
  end;
  raise exception 'FALLO: %', msg;
end;
$$;
create function pg_temp.exists_file(path text) returns boolean language sql security definer as $$
  select exists (select 1 from storage.objects where name = '34000000-0000-4000-a000-000000000001/' || path)
$$;

-- ---------- B-01: lo aprobado no se cambia ni se borra ----------
select pg_temp.as_user('34000000-0000-4000-a000-000000000001');
do $$
declare n integer;
begin
  begin
    update storage.objects set name = name || '.x' where bucket_id = 'artifact-files' and name like '%/v1.zip';
    get diagnostics n = row_count;
  exception when insufficient_privilege then n := 0;
  end;
  perform pg_temp.check(n = 0, 'no se cambia un paquete ya registrado');
  begin
    update storage.objects set name = name || '.x' where bucket_id in ('artifact-media', 'artifact-demos');
    get diagnostics n = row_count;
  exception when insufficient_privilege then n := 0;
  end;
  perform pg_temp.check(n = 0, 'no se cambian portadas, capturas ni demos');
end $$;
delete from storage.objects where name like '34000000-0000-4000-a000-000000000001/%';
reset role;
select pg_temp.check(pg_temp.exists_file('a1/v1.zip'), 'el paquete aprobado sigue ahí');
select pg_temp.check(pg_temp.exists_file('a1/portada.png'), 'la portada publicada sigue ahí');
select pg_temp.check(pg_temp.exists_file('a1/captura.png'), 'la captura publicada sigue ahí');
select pg_temp.check(pg_temp.exists_file('a1/demo.html'), 'la demo publicada sigue ahí');
select pg_temp.check(not pg_temp.exists_file('a1/suelto.zip'), 'un paquete sin registrar sí se borra');
select pg_temp.check(not pg_temp.exists_file('a1/sustituida.png'), 'una imagen que ya no se usa sí se borra');
select pg_temp.check(not pg_temp.exists_file('a3/v1.zip'), 'el paquete pendiente de un borrador sí se borra');
select pg_temp.check(not pg_temp.exists_file('a3/portada.png'), 'la portada de un borrador sí se borra');

-- ---------- B-02: el enlace de un producto de pago no es público ----------
select pg_temp.as_anon();
select pg_temp.fails('select claude_share_url from public.artifacts', '42501', 'un visitante no lee el enlace');
select pg_temp.fails('select rejection_reason from public.artifacts', '42501', 'un visitante no lee el motivo de rechazo');
select pg_temp.fails('select suspension_reason from public.artifacts', '42501', 'un visitante no lee el motivo de suspensión');
select pg_temp.check(public.free_share_link('34a00000-0000-4000-a000-000000000001') is null, 'de pago: sin enlace en la ficha');
select pg_temp.check(public.free_share_link('34a00000-0000-4000-a000-000000000002') = 'https://claude.ai/gratis', 'gratis: con enlace');
select pg_temp.check(public.free_share_link('34a00000-0000-4000-a000-000000000003') is null, 'borrador: sin enlace');
select pg_temp.fails($$select * from public.artifact_private_fields('{}')$$, '42501', 'los campos privados piden sesión');
select pg_temp.fails('select payouts_enabled from public.profiles', '42501', 'el estado de cobros no es público');
reset role;
select pg_temp.as_user('34000000-0000-4000-a000-000000000004');
select pg_temp.fails('select claude_share_url from public.artifacts', '42501', 'con cuenta tampoco se lee el enlace');
select pg_temp.check((select count(*) = 0 from public.artifact_private_fields(array['34a00000-0000-4000-a000-000000000001']::uuid[])),
  'otra creadora no ve los campos privados');
reset role;
select pg_temp.as_user('34000000-0000-4000-a000-000000000001');
select pg_temp.check((select claude_share_url = 'https://claude.ai/pago'
                        from public.artifact_private_fields(array['34a00000-0000-4000-a000-000000000001']::uuid[])),
  'su creadora sí los ve');

-- ---------- B-04: el creador ve sus ventas, no a quien compra ----------
select pg_temp.check((select count(*) = 0 from public.orders), 'el creador no lee pedidos');
select pg_temp.check((select count(*) = 1 and bool_and(amount_cents = 900 and artifact_title = 'De pago')
                        from public.my_sales(now() - interval '1 day')), 've el importe de su venta');

-- ---------- B-07: precio mínimo de 2 € ----------
select pg_temp.fails($$update public.artifacts set price_cents = 199 where id = '34a00000-0000-4000-a000-000000000003'$$,
  '23514', 'menos de 2 € no se admite');
update public.artifacts set price_cents = 200 where id = '34a00000-0000-4000-a000-000000000003';
update public.artifacts set price_cents = 0 where id = '34a00000-0000-4000-a000-000000000003';
reset role;
select pg_temp.as_user('34000000-0000-4000-a000-000000000004');
select pg_temp.check((select count(*) = 0 from public.my_sales(now() - interval '1 day')), 'nadie ve ventas ajenas');
reset role;
select pg_temp.as_user('34000000-0000-4000-a000-000000000002');
select pg_temp.check((select count(*) = 1 from public.orders), 'quien compra ve su pedido');
reset role;

-- ---------- B-03: una devolución no se paga dos veces ----------
select pg_temp.as_server();
select * from public.stripe_checkout_completed('34f00000-0000-4000-a000-000000000001', 'cs_34', 'pi_34', 900, 156);
create temp table op on commit drop as
  select * from public.refund_operation_open('34f00000-0000-4000-a000-000000000001', null, 900, null);
grant select on op to public;
select pg_temp.check((select x.id = op.id from op, public.refund_operation_open('34f00000-0000-4000-a000-000000000001', null, 900, null) x),
  'decidir otra vez continúa la misma operación');
select pg_temp.fails(format('select public.refund_operation_sent(%L, %L)', (select id from op), ''), '22023', 'hace falta el id de Stripe');
select public.refund_operation_failed((select id from op));
select public.refund_operation_sent((select id from op), 're_34');
select public.refund_operation_rejected((select id from op));
reset role;
select pg_temp.check((select status = 'recovering' and stripe_refund_id = 're_34' and attempts = 1
                        from public.refund_operations where id = (select id from op)),
  'lo ya devuelto no se puede dar por rechazado');

select pg_temp.as_user('34000000-0000-4000-a000-000000000002');
select pg_temp.fails('select * from public.refund_operations', '42501', 'las operaciones no se leen por la API');
select pg_temp.fails('select * from public.admin_refund_operations()', '42501', 'solo finanzas ve las devoluciones a medias');
select pg_temp.fails(format('select * from public.admin_refund_operation_retry(%L)', (select id from op)), '42501', 'solo finanzas reintenta');
select pg_temp.fails($$select public.refund_operation_open('34f00000-0000-4000-a000-000000000001', null, 1, null)$$, '42501',
  'solo el servidor abre operaciones');
reset role;
select pg_temp.as_user('34000000-0000-4000-a000-000000000003');
select pg_temp.check((select count(*) = 1 from public.admin_refund_operations() where order_id = '34f00000-0000-4000-a000-000000000001'),
  'finanzas la ve a medias');
select pg_temp.check((select payment_intent = 'pi_34' and stripe_refund_id = 're_34'
                        from public.admin_refund_operation_retry((select id from op))), 'y la reintenta con lo ya hecho');
reset role;
select pg_temp.check(exists (select 1 from public.audit_log where action = 'refund.retried'), 'el reintento queda en la auditoría');

select pg_temp.as_server();
select public.refund_operation_done((select id from op), 564);
select public.refund_operation_done((select id from op), 564);
reset role;
select pg_temp.check((select status = 'done' and recovered_cents = 564 from public.refund_operations where id = (select id from op)), 'terminada');
select pg_temp.check((select count(*) = 1 from public.ledger_entries
                       where order_id = '34f00000-0000-4000-a000-000000000001' and kind = 'transfer_reversal'),
  'lo recuperado se anota una sola vez en el libro');

-- Si Stripe la rechaza, la solicitud vuelve a poder decidirse.
insert into public.refund_requests (id, order_id, buyer_id, reason, description, status, consent_given, within_withdrawal_period, due_at)
select '34e00000-0000-4000-a000-000000000001', o.id, o.buyer_id, 'not_conforming', 'No carga los datos de ejemplo.', 'approved', true, true, now()
  from public.orders o where o.id = '34f00000-0000-4000-a000-000000000001';
select pg_temp.as_server();
create temp table op2 on commit drop as
  select * from public.refund_operation_open('34f00000-0000-4000-a000-000000000001', '34e00000-0000-4000-a000-000000000001', 300, 198);
select public.refund_operation_rejected((select id from op2));
select pg_temp.check((select x.id <> op2.id from op2, public.refund_operation_open('34f00000-0000-4000-a000-000000000001', '34e00000-0000-4000-a000-000000000001', 300, 198) x),
  'tras un rechazo se abre una operación nueva');
reset role;
select pg_temp.check((select status = 'failed' and stripe_refund_id is null from public.refund_requests where id = '34e00000-0000-4000-a000-000000000001'),
  'la solicitud consta como fallida, no como devuelta');

rollback;
