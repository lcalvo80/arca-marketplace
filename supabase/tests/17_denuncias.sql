-- V15 (MOD-05, MOD-06): denuncias con acuse, prueba preservada, decisión
-- motivada, suspensión cautelar y nadie decide sobre lo suyo.
begin;

insert into auth.users (id, email, raw_user_meta_data) values
  ('17a00000-0000-4000-a000-000000000001', 'den.admin@example.com', '{}'),
  ('17a00000-0000-4000-a000-000000000002', 'den.creadora@example.com', '{}'),
  ('17a00000-0000-4000-a000-000000000003', 'den.compradora@example.com', '{}'),
  ('17a00000-0000-4000-a000-000000000004', 'den.moderadora@example.com', '{}');
update public.profiles set role = 'admin' where id = '17a00000-0000-4000-a000-000000000001';
update public.profiles set role = 'creator', creator_since = now(), creator_agreement_at = now()
 where id in ('17a00000-0000-4000-a000-000000000002', '17a00000-0000-4000-a000-000000000004');
insert into public.staff_roles (user_id, role, granted_by)
values ('17a00000-0000-4000-a000-000000000004', 'moderator', '17a00000-0000-4000-a000-000000000001');

create function pg_temp.as_user(uid uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims',
    json_build_object('sub', uid, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  execute 'set local role authenticated';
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

-- Un producto publicado de la creadora y otro de la moderadora.
insert into public.artifacts (id, creator_id, slug, title, status) values
  ('17b00000-0000-4000-a000-000000000001', '17a00000-0000-4000-a000-000000000002', 'den-uno', 'Denunciado', 'approved'),
  ('17b00000-0000-4000-a000-000000000002', '17a00000-0000-4000-a000-000000000004', 'den-dos', 'De la moderadora', 'approved'),
  ('17b00000-0000-4000-a000-000000000003', '17a00000-0000-4000-a000-000000000002', 'den-borrador', 'Borrador', 'draft');
insert into public.artifact_versions (id, artifact_id, version, file_path, file_size, sha256, review_status, is_current) values
  ('17c00000-0000-4000-a000-000000000001', '17b00000-0000-4000-a000-000000000001', '1.0.0', 'd/1.zip', 10, repeat('a', 64), 'approved', true),
  ('17c00000-0000-4000-a000-000000000002', '17b00000-0000-4000-a000-000000000002', '1.0.0', 'd/2.zip', 10, repeat('b', 64), 'approved', true);

-- ---------- Denunciar con sesión ----------
select pg_temp.as_user('17a00000-0000-4000-a000-000000000003');

select pg_temp.fails($$select public.submit_report('17b00000-0000-4000-a000-000000000001', 'nada', 'Un detalle suficientemente largo.')$$,
  'motivo inventado');
select pg_temp.fails($$select public.submit_report('17b00000-0000-4000-a000-000000000001', 'other', 'corto')$$,
  'detalle demasiado corto');
select pg_temp.fails($$select public.submit_report('17b00000-0000-4000-a000-000000000001', 'copyright', 'Es una copia de mi trabajo, sin más.')$$,
  'derechos de autor sin prueba ni detalle suficiente');
select pg_temp.fails($$select public.submit_report('17b00000-0000-4000-a000-000000000003', 'other', 'Un borrador que nadie debería ver.')$$,
  'un borrador no se puede denunciar');
select pg_temp.fails($$insert into public.reports (reporter_id, artifact_id, reason) values ('17a00000-0000-4000-a000-000000000003', '17b00000-0000-4000-a000-000000000001', 'other')$$,
  'la tabla no se escribe directamente');

create temp table t_report on commit drop as
select * from public.submit_report('17b00000-0000-4000-a000-000000000001', 'malware',
  'El paquete pide credenciales y las envía a un servidor externo.', 'https://example.com/analisis');
grant all on t_report to authenticated, service_role;

select pg_temp.check((select number from t_report) > 0, 'la denuncia tiene número de acuse');
select pg_temp.fails($$select public.submit_report('17b00000-0000-4000-a000-000000000001', 'other', 'Otra denuncia sobre lo mismo, repetida.')$$,
  'no se repite una denuncia abierta sobre el mismo producto');
select pg_temp.check((select count(*) from public.my_reports()) = 1, 'quien denuncia ve su denuncia');

reset role;
select pg_temp.check((select urgent and version_label = '1.0.0' and version_sha256 = repeat('a', 64)
                        from public.reports where id = (select id from t_report)),
  'malware entra como urgente y guarda la versión y su huella');

-- ---------- El creador no ve las denuncias ni quién denunció ----------
select pg_temp.as_user('17a00000-0000-4000-a000-000000000002');
select pg_temp.check((select count(*) from public.reports) = 0, 'el creador no lee las denuncias');
select pg_temp.fails($$select public.submit_report('17b00000-0000-4000-a000-000000000001', 'other', 'Me denuncio a mí misma por probar.')$$,
  'nadie denuncia su propio producto');
reset role;

-- ---------- Sin cuenta: solo el servidor ----------
select pg_temp.as_user('17a00000-0000-4000-a000-000000000003');
select pg_temp.fails($$select public.submit_public_report('titular@example.com', '17b00000-0000-4000-a000-000000000001', 'copyright', 'Copia literal de mi plantilla publicada en 2025.', 'https://example.com/original')$$,
  'una persona con sesión no usa el formulario del servidor');
reset role;
set local role service_role;
select pg_temp.check((select count(*) from public.submit_public_report('Titular@Example.com', '17b00000-0000-4000-a000-000000000001',
  'copyright', 'Copia literal de mi plantilla publicada en 2025.', 'https://example.com/original')) = 1,
  'el servidor abre la denuncia de un titular sin cuenta');
select pg_temp.fails($$select public.submit_public_report('no-es-correo', '17b00000-0000-4000-a000-000000000001', 'other', 'Un detalle suficientemente largo.')$$,
  'sin correo válido no hay denuncia pública');
reset role;
select pg_temp.check((select contact_email from public.reports where reporter_id is null and artifact_id = '17b00000-0000-4000-a000-000000000001') = 'titular@example.com',
  'se guarda el correo del titular en minúsculas');

-- ---------- Decidir: con motivo, con suspensión y nunca sobre lo suyo ----------
select pg_temp.as_user('17a00000-0000-4000-a000-000000000004');
select pg_temp.fails($$select public.admin_decide_report((select id from t_report), 'resolved', 'corto', false)$$,
  'resolver exige un motivo');
select pg_temp.fails($$select public.admin_resolve_report((select id from t_report), 'resolved')$$,
  'la función antigua no resuelve sin motivo');
select public.admin_resolve_report((select id from t_report), 'reviewing');
select public.admin_decide_report((select id from t_report), 'resolved',
  'Confirmado: el paquete envía credenciales fuera. Producto suspendido.', true);
reset role;

select pg_temp.check((select status = 'archived' and suspended_at is not null
                        from public.artifacts where id = '17b00000-0000-4000-a000-000000000001'),
  'la suspensión saca el producto del catálogo');
select pg_temp.check(not public.artifact_purchasable('17b00000-0000-4000-a000-000000000001'),
  'un producto suspendido no se puede comprar');
select pg_temp.check((select status = 'resolved' and decision like 'Confirmado%' and suspended and decided_at is not null
                        from public.reports where id = (select id from t_report)),
  'la decisión queda registrada');
select pg_temp.check((select count(*) from public.audit_log where entity = 'report' and entity_id = (select id::text from t_report)) >= 3,
  'creación, revisión y decisión quedan en el registro');

-- El creador no puede volver a publicarlo por su cuenta.
select pg_temp.as_user('17a00000-0000-4000-a000-000000000002');
select pg_temp.fails($$update public.artifacts set status = 'pending_review' where id = '17b00000-0000-4000-a000-000000000001'$$,
  'el creador no mueve un producto suspendido');
reset role;

-- La moderadora no decide sobre su propio producto.
select pg_temp.as_user('17a00000-0000-4000-a000-000000000003');
create temp table t_own on commit drop as
select * from public.submit_report('17b00000-0000-4000-a000-000000000002', 'broken',
  'No arranca: el archivo principal está vacío en la versión 1.0.0.');
grant all on t_own to authenticated;
reset role;
select pg_temp.as_user('17a00000-0000-4000-a000-000000000004');
select pg_temp.fails($$select public.admin_decide_report((select id from t_own), 'dismissed', 'No veo problema en el paquete.', false)$$,
  'nadie decide sobre su propio producto');
select pg_temp.fails($$select public.admin_lift_suspension('17b00000-0000-4000-a000-000000000001', 'corto')$$,
  'levantar exige motivo');
select public.admin_lift_suspension('17b00000-0000-4000-a000-000000000001',
  'El creador publicó una versión corregida y revisada.');
reset role;
select pg_temp.check((select status = 'approved' and suspended_at is null
                        from public.artifacts where id = '17b00000-0000-4000-a000-000000000001'),
  'levantar la suspensión devuelve el producto al catálogo');

-- Una compradora no decide denuncias.
select pg_temp.as_user('17a00000-0000-4000-a000-000000000003');
select pg_temp.fails($$select public.admin_decide_report((select id from t_own), 'dismissed', 'Me parece bien así como está.', false)$$,
  'sin rol de moderación no se decide');
reset role;

-- El aviso al creador no lleva quién denunció; el correo de quien denunció, sí.
set local role service_role;
select pg_temp.check((select reporter_email = 'den.compradora@example.com' and creator_email = 'den.creadora@example.com'
                        from public.report_notify_target((select id from t_report))),
  'los avisos llegan a quien denunció y al creador');
reset role;

rollback;
