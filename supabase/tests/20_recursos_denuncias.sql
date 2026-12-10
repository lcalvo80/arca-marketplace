-- V15 (resto): recurso con plazo decidido por otra persona y aviso a compradores (MOD-05, MOD-06).
begin;

insert into auth.users (id, email, raw_user_meta_data) values
  ('20a00000-0000-4000-a000-000000000001', 'rec.admin@example.com', '{}'),
  ('20a00000-0000-4000-a000-000000000002', 'rec.creadora@example.com', '{}'),
  ('20a00000-0000-4000-a000-000000000003', 'rec.denuncia@example.com', '{}'),
  ('20a00000-0000-4000-a000-000000000004', 'rec.mod1@example.com', '{}'),
  ('20a00000-0000-4000-a000-000000000005', 'rec.mod2@example.com', '{}'),
  ('20a00000-0000-4000-a000-000000000006', 'rec.compra@example.com', '{}'),
  ('20a00000-0000-4000-a000-000000000007', 'rec.otra@example.com', '{}');
update public.profiles set role = 'admin' where id = '20a00000-0000-4000-a000-000000000001';
update public.profiles set role = 'creator', creator_since = now(), creator_agreement_at = now()
 where id = '20a00000-0000-4000-a000-000000000002';
insert into public.staff_roles (user_id, role, granted_by) values
  ('20a00000-0000-4000-a000-000000000004', 'moderator', '20a00000-0000-4000-a000-000000000001'),
  ('20a00000-0000-4000-a000-000000000005', 'moderator', '20a00000-0000-4000-a000-000000000001');

create function pg_temp.as_user(uid uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims',
    json_build_object('sub', uid, 'role', 'authenticated', 'aal', 'aal2')::text, true);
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
create function pg_temp.fails(sql text, msg text) returns void language plpgsql as $$
begin
  begin
    execute sql;
  exception when others then
    return;
  end;
  raise exception 'FALLO (debía fallar): %', msg;
end;
$$;

insert into public.artifacts (id, creator_id, slug, title, status) values
  ('20b00000-0000-4000-a000-000000000001', '20a00000-0000-4000-a000-000000000002', 'rec-uno', 'Recurrido', 'approved'),
  ('20b00000-0000-4000-a000-000000000002', '20a00000-0000-4000-a000-000000000002', 'rec-dos', 'Descartado', 'approved');
insert into public.artifact_versions (id, artifact_id, version, file_path, file_size, sha256, review_status, is_current) values
  ('20c00000-0000-4000-a000-000000000001', '20b00000-0000-4000-a000-000000000001', '1.0.0', 'r/1.zip', 10, repeat('a', 64), 'approved', true),
  ('20c00000-0000-4000-a000-000000000002', '20b00000-0000-4000-a000-000000000002', '1.0.0', 'r/2.zip', 10, repeat('b', 64), 'approved', true);
-- Una persona ya lo tiene en su biblioteca.
insert into public.entitlements (buyer_id, artifact_id) values
  ('20a00000-0000-4000-a000-000000000006', '20b00000-0000-4000-a000-000000000001');

-- Dos denuncias: una se resuelve con suspensión y otra se descarta.
select pg_temp.as_user('20a00000-0000-4000-a000-000000000003');
create temp table t_res on commit drop as
  select * from public.submit_report('20b00000-0000-4000-a000-000000000001', 'malware',
    'Envía los datos de la conversación a un servidor externo.');
create temp table t_dis on commit drop as
  select * from public.submit_report('20b00000-0000-4000-a000-000000000002', 'broken',
    'No carga el panel principal al abrirlo.');
grant select on t_res, t_dis to public;
-- Antes de decidir no se recurre.
select pg_temp.fails($$select public.appeal_report((select id from t_dis), 'Todavía no hay decisión que recurrir.')$$,
  'sin decisión no hay recurso');
reset role;

select pg_temp.as_user('20a00000-0000-4000-a000-000000000004');
select public.admin_decide_report((select id from t_res), 'resolved', 'Confirmado el envío de datos a un tercero.', true);
select public.admin_decide_report((select id from t_dis), 'dismissed', 'El panel carga bien en las pruebas.', false);
reset role;

-- ---------- Compradores afectados ----------
select pg_temp.as_server();
select pg_temp.check((select count(*) = 1 and bool_and(email = 'rec.compra@example.com' and reason = 'malware')
                        from public.report_affected_buyers((select id from t_res))),
  'quien tiene el producto suspendido recibe el aviso');
select pg_temp.check((select count(*) = 0 from public.report_affected_buyers((select id from t_dis))),
  'sin suspensión no se avisa');
reset role;
select pg_temp.as_user('20a00000-0000-4000-a000-000000000003');
select pg_temp.fails($$select * from public.report_affected_buyers((select id from t_res))$$,
  'la lista de compradores solo la ve el servidor');
reset role;

-- ---------- Recurso del creador ----------
select pg_temp.as_user('20a00000-0000-4000-a000-000000000007');
select pg_temp.fails($$select * from public.my_appeal((select id from t_res))$$, 'un tercero no ve la denuncia');
select pg_temp.fails($$select public.appeal_report((select id from t_res), 'No tengo nada que ver con esto.')$$,
  'un tercero no recurre');
reset role;

select pg_temp.as_user('20a00000-0000-4000-a000-000000000002');
select pg_temp.check((select can_appeal and role = 'creator' and suspended from public.my_appeal((select id from t_res))),
  'la creadora ve la decisión y puede recurrirla');
select pg_temp.fails($$select public.appeal_report((select id from t_dis), 'Quiero recurrir aunque me dieron la razón.')$$,
  'no se recurre una decisión a favor');
select pg_temp.fails($$select public.appeal_report((select id from t_res), 'corto')$$, 'el recurso se explica');
create temp table t_app on commit drop as
  select public.appeal_report((select id from t_res), 'Solo envía datos al servidor que el usuario configura.') as id;
grant select on t_app to public;
select pg_temp.fails($$select public.appeal_report((select id from t_res), 'Lo recurro una segunda vez por si acaso.')$$,
  'un solo recurso por persona');
select pg_temp.check((select not can_appeal and appeal_status = 'open' and appeal_due_at > now() + interval '71 hours'
                        from public.my_appeal((select id from t_res))),
  'el recurso queda abierto con 72 horas para responder');
select pg_temp.fails($$select * from public.admin_report_appeals()$$, 'la creadora no ve la cola de recursos');
reset role;

-- Lo decide otra persona: no quien tomó la decisión.
select pg_temp.as_user('20a00000-0000-4000-a000-000000000004');
select pg_temp.check((select count(*) = 1 from public.admin_report_appeals()), 'moderación ve el recurso');
select pg_temp.fails($$select public.admin_decide_appeal((select id from t_app), true, 'Reviso mi propia decisión.')$$,
  'quien decidió no revisa su decisión');
reset role;
select pg_temp.as_user('20a00000-0000-4000-a000-000000000005');
select pg_temp.fails($$select public.admin_decide_appeal((select id from t_app), true, 'corto')$$, 'la decisión se motiva');
select public.admin_decide_appeal((select id from t_app), true,
  'El destino de los datos lo elige el usuario y está documentado en la ficha.');
reset role;
select pg_temp.check((select status = 'approved' and suspended_at is null from public.artifacts
                       where id = '20b00000-0000-4000-a000-000000000001'),
  'si gana la creadora, el producto vuelve al catálogo');
select pg_temp.check((select status = 'overturned' and decision like 'El destino%' from public.report_appeals
                       where id = (select id from t_app)),
  'el recurso guarda su decisión');
select pg_temp.check(exists (select 1 from public.audit_log where action = 'report.appeal_overturned'),
  'queda en la auditoría');
select pg_temp.as_server();
select pg_temp.check((select email = 'rec.creadora@example.com' and status = 'overturned' and role = 'creator'
                        from public.appeal_notify_target((select id from t_app))),
  'el aviso de la decisión va a quien recurrió');
reset role;

-- ---------- Recurso de quien denunció ----------
select pg_temp.as_user('20a00000-0000-4000-a000-000000000003');
select pg_temp.check((select can_appeal and role = 'reporter' from public.my_appeal((select id from t_dis))),
  'quien denunció puede recurrir un descarte');
create temp table t_app2 on commit drop as
  select public.appeal_report((select id from t_dis), 'Adjunto vídeo: el panel queda en blanco en Claude.ai.') as id;
grant select on t_app2 to public;
reset role;
select pg_temp.as_user('20a00000-0000-4000-a000-000000000005');
select public.admin_decide_appeal((select id from t_app2), true, 'Reproducido el fallo con el vídeo: se revisa de nuevo.');
reset role;
select pg_temp.check((select status = 'reviewing' and decided_at is null from public.reports where id = (select id from t_dis)),
  'si gana quien denunció, la denuncia vuelve a revisión');

-- ---------- Plazo de seis meses ----------
update public.reports set status = 'dismissed', decided_at = now() - interval '7 months',
       resolved_by = '20a00000-0000-4000-a000-000000000004'
 where id = (select id from t_dis);
delete from public.report_appeals where id = (select id from t_app2);
select pg_temp.as_user('20a00000-0000-4000-a000-000000000003');
select pg_temp.check((select not can_appeal from public.my_appeal((select id from t_dis))), 'fuera de plazo no se puede');
select pg_temp.fails($$select public.appeal_report((select id from t_dis), 'Recurro siete meses después de la decisión.')$$,
  'pasados seis meses no se recurre');
reset role;

rollback;
