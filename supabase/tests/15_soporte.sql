-- V8 (SUP-02, SUP-03, VEN-06): casos de soporte.
begin;

insert into auth.users (id, email, raw_user_meta_data) values
  ('15a00000-0000-4000-a000-000000000001', 'sop.creadora@example.com', '{}'),
  ('15a00000-0000-4000-a000-000000000002', 'sop.compradora@example.com', '{}'),
  ('15a00000-0000-4000-a000-000000000003', 'sop.ajena@example.com', '{}'),
  ('15a00000-0000-4000-a000-000000000004', 'sop.admin@example.com', '{}');
update public.profiles set role = 'creator', creator_since = now(), creator_agreement_at = now()
 where id = '15a00000-0000-4000-a000-000000000001';
update public.profiles set role = 'admin' where id = '15a00000-0000-4000-a000-000000000004';
update public.profiles set display_name = 'Compradora Soporte' where id = '15a00000-0000-4000-a000-000000000002';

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
create temp table ids (k text primary key, v uuid);
grant all on ids to authenticated;

insert into public.artifacts (id, creator_id, slug, title, status, price_cents)
values ('15b00000-0000-4000-a000-000000000001', '15a00000-0000-4000-a000-000000000001', 'soporte', 'Soporte', 'approved', 900);
insert into public.orders (id, buyer_id, artifact_id, amount_cents, platform_fee_cents, status)
values ('15d00000-0000-4000-a000-000000000001', '15a00000-0000-4000-a000-000000000002',
        '15b00000-0000-4000-a000-000000000001', 900, 135, 'paid');
insert into public.entitlements (buyer_id, artifact_id, order_id)
values ('15a00000-0000-4000-a000-000000000002', '15b00000-0000-4000-a000-000000000001', '15d00000-0000-4000-a000-000000000001');

-- ---------- Abrir un caso ----------
select pg_temp.as_user('15a00000-0000-4000-a000-000000000002');
do $$ begin
  perform public.open_ticket('download', 'Ayuda', 'corto');
  raise exception 'FALLO: hay que explicar qué pasa';
exception when invalid_parameter_value then null; end $$;
insert into ids select 'caso', id from public.open_ticket('download', 'No se descarga',
  'Al pulsar descargar aparece un error.', null, null, '15d00000-0000-4000-a000-000000000001');
select pg_temp.check((select count(*) from public.my_tickets()) = 1, 've su caso');
select pg_temp.check((select artifact_title from public.my_tickets()) = 'Soporte', 'ligado al producto del pedido');
select pg_temp.check((select status from public.ticket_detail((select v from ids where k = 'caso'))) = 'open', 'abierto');
do $$ begin
  insert into public.tickets (requester_id, category, subject, due_at) values (auth.uid(), 'other', 'xxx', now());
  raise exception 'FALLO: la tabla no se escribe directamente';
exception when insufficient_privilege then null; end $$;
-- Un pedido ajeno no se enlaza.
insert into ids select 'seguridad', id from public.open_ticket('security', 'Posible fallo de seguridad',
  'El artefacto pide una clave de API.', '15b00000-0000-4000-a000-000000000001', null, gen_random_uuid());
reset role;
select pg_temp.check((select priority from public.tickets where id = (select v from ids where k = 'seguridad')) = 'high',
  'seguridad entra con prioridad alta');
select pg_temp.check((select order_id is null from public.tickets where id = (select v from ids where k = 'seguridad')),
  'un pedido que no es suyo no se enlaza');

-- ---------- Terceros: ni la ajena ni la creadora (sin compartir) ----------
select pg_temp.as_user('15a00000-0000-4000-a000-000000000003');
select pg_temp.check((select count(*) from public.my_tickets()) = 0, 'la ajena no ve casos');
do $$ begin
  perform public.ticket_detail((select v from ids where k = 'caso'));
  raise exception 'FALLO: la ajena no abre el caso';
exception when no_data_found then null; end $$;
do $$ begin
  perform public.reply_ticket((select v from ids where k = 'caso'), 'Hola');
  raise exception 'FALLO: la ajena no responde';
exception when no_data_found then null; end $$;
reset role;
select pg_temp.as_user('15a00000-0000-4000-a000-000000000001');
select pg_temp.check((select count(*) from public.creator_tickets()) = 0, 'sin compartir, la creadora no lo ve');
do $$ begin
  perform public.admin_tickets();
  raise exception 'FALLO: solo soporte ve la bandeja';
exception when insufficient_privilege then null; end $$;
reset role;

-- ---------- Soporte: asigna, nota interna y comparte con la creadora ----------
select pg_temp.as_user('15a00000-0000-4000-a000-000000000004');
select pg_temp.check((select count(*) from public.admin_tickets()) >= 2, 'soporte ve la bandeja');
select public.admin_update_ticket((select v from ids where k = 'caso'), 'open', 'normal', true, true);
select pg_temp.check((select status from public.ticket_detail((select v from ids where k = 'caso'))) = 'assigned', 'asignado');
select pg_temp.check((select contact_email from public.ticket_detail((select v from ids where k = 'caso'))) = 'sop.compradora@example.com',
  'soporte ve el correo');
select public.reply_ticket((select v from ids where k = 'caso'), 'Nota: revisar el bucket.', true);
reset role;

select pg_temp.as_user('15a00000-0000-4000-a000-000000000001');
select pg_temp.check((select count(*) from public.creator_tickets()) = 1, 'compartido, la creadora lo ve');
select pg_temp.check((select requester_name from public.ticket_detail((select v from ids where k = 'caso'))) = 'Cliente',
  'sin el nombre de la compradora');
select pg_temp.check((select contact_email is null and order_id is null
                        from public.ticket_detail((select v from ids where k = 'caso'))), 'ni su correo ni el pedido');
select pg_temp.check((select messages::text not like '%bucket%' from public.ticket_detail((select v from ids where k = 'caso'))),
  'ni las notas internas');
select public.reply_ticket((select v from ids where k = 'caso'), 'Sube la versión 1.0.1, ya está corregido.');
select pg_temp.check((select creator_due_at is null from public.ticket_detail((select v from ids where k = 'caso'))),
  'al responder se cumple su plazo');
reset role;

-- ---------- Respuesta de soporte, resolución y reapertura ----------
select pg_temp.as_user('15a00000-0000-4000-a000-000000000004');
select public.reply_ticket((select v from ids where k = 'caso'), '¿Te funciona ya?');
select pg_temp.check((select status from public.ticket_detail((select v from ids where k = 'caso'))) = 'waiting', 'espera respuesta');
select public.admin_update_ticket((select v from ids where k = 'caso'), 'resolved', 'normal', false, true);
reset role;
select pg_temp.as_user('15a00000-0000-4000-a000-000000000002');
select pg_temp.check((select messages::text not like '%bucket%' from public.ticket_detail((select v from ids where k = 'caso'))),
  'la compradora tampoco ve notas internas');
select public.reply_ticket((select v from ids where k = 'caso'), 'Sigue fallando en el móvil.');
select pg_temp.check((select status from public.ticket_detail((select v from ids where k = 'caso'))) = 'assigned', 'se reabre');
reset role;
select pg_temp.check(exists (select 1 from public.audit_log where action = 'ticket.reopen'), 'reapertura auditada');
select pg_temp.as_user('15a00000-0000-4000-a000-000000000004');
select public.admin_update_ticket((select v from ids where k = 'caso'), 'closed', 'normal', false, false);
reset role;
select pg_temp.as_user('15a00000-0000-4000-a000-000000000002');
do $$ begin
  perform public.reply_ticket((select v from ids where k = 'caso'), 'Una cosa más');
  raise exception 'FALLO: un caso cerrado no admite mensajes';
exception when object_not_in_prerequisite_state then null; end $$;
reset role;
select pg_temp.as_user('15a00000-0000-4000-a000-000000000001');
select pg_temp.check((select count(*) from public.creator_tickets()) = 0, 'al dejar de compartir, la creadora no lo ve');
reset role;

-- ---------- Escalado por vencimiento (VEN-06) ----------
select pg_temp.as_user('15a00000-0000-4000-a000-000000000004');
select public.admin_update_ticket((select v from ids where k = 'seguridad'), 'assigned', 'normal', true, true);
reset role;
update public.tickets set creator_due_at = now() - interval '1 hour' where id = (select v from ids where k = 'seguridad');
set local role service_role;
select pg_temp.check(public.escalate_overdue_tickets() = 1, 'escala el vencido');
reset role;
select pg_temp.check((select escalated_at is not null and priority = 'high' and creator_due_at is null
                        from public.tickets where id = (select v from ids where k = 'seguridad')), 'vuelve a soporte');

-- ---------- Contacto sin cuenta: solo desde el servidor ----------
select set_config('request.jwt.claims', '{"role": "anon"}', true);
set local role anon;
do $$ begin
  perform public.open_contact_ticket('alguien@example.com', 'other', 'Pregunta', 'Quiero saber cómo vender.');
  raise exception 'FALLO: el anónimo no abre casos directamente';
exception when insufficient_privilege then null; end $$;
reset role;
set local role service_role;
select pg_temp.check((select number from public.open_contact_ticket('alguien@example.com', 'other', 'Pregunta',
  'Quiero saber cómo vender.')) > 0, 'el servidor abre el caso con número');
reset role;

rollback;
