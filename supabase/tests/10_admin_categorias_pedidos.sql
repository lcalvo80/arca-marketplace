-- Categorías y reembolsos desde el admin: solo un admin puede, y queda auditado.
begin;

insert into auth.users (id, email, raw_user_meta_data) values
  ('1a000000-0000-4000-a000-000000000001', 'cat.comprador@example.com', '{}'),
  ('1a000000-0000-4000-a000-000000000002', 'cat.admin@example.com', '{}');
update public.profiles set role = 'admin' where id = '1a000000-0000-4000-a000-000000000002';

insert into public.orders (id, buyer_id, artifact_id, amount_cents, status, stripe_payment_intent_id) values
  ('1b000000-0000-4000-a000-000000000001', '1a000000-0000-4000-a000-000000000001',
   (select id from public.artifacts where slug = 'calculadora-de-precios'), 900, 'paid', 'pi_prueba_1'),
  ('1b000000-0000-4000-a000-000000000002', '1a000000-0000-4000-a000-000000000001',
   (select id from public.artifacts where slug = 'calculadora-de-precios'), 900, 'pending', null);

create function pg_temp.as_user(uid uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
end;
$$;

create function pg_temp.check(ok boolean, msg text) returns void language plpgsql as $$
begin
  if not coalesce(ok, false) then
    raise exception 'FALLO: %', msg;
  end if;
end;
$$;

-- ---------- Comprador: nada de esto ----------
select pg_temp.as_user('1a000000-0000-4000-a000-000000000001');
do $$ begin
  perform public.admin_save_category(null, 'nueva', 'Nueva', 'New', null, 11::smallint);
  raise exception 'FALLO: un comprador no crea categorías';
exception when insufficient_privilege then null; end $$;
do $$ begin
  perform * from public.admin_list_orders(null, 10);
  raise exception 'FALLO: un comprador no lista pedidos';
exception when insufficient_privilege then null; end $$;
do $$ begin
  perform * from public.admin_refund_order('1b000000-0000-4000-a000-000000000001', 'Quiero mi dinero');
  raise exception 'FALLO: un comprador no reembolsa';
exception when insufficient_privilege then null; end $$;
do $$ begin
  insert into public.categories (slug, name_es, name_en) values ('directa', 'Directa', 'Direct');
  raise exception 'FALLO: nadie escribe categorías sin pasar por las funciones';
exception when insufficient_privilege then null; end $$;
reset role;

-- ---------- Admin: categorías ----------
select pg_temp.as_user('1a000000-0000-4000-a000-000000000002');
create temp table nueva as
  select public.admin_save_category(null, 'musica', 'Música', 'Music', 'music', 11::smallint) as id;
select pg_temp.check((select name_en from public.categories where slug = 'musica') = 'Music',
  'el admin crea una categoría');
select public.admin_save_category((select id from nueva), 'musica', 'Música y audio', 'Music & audio', 'music', 11::smallint);
select pg_temp.check((select name_es from public.categories where slug = 'musica') = 'Música y audio',
  'el admin renombra una categoría');
do $$ begin
  perform public.admin_save_category(null, 'productividad', 'Otra', 'Other', null, 1::smallint);
  raise exception 'FALLO: no se repite un identificador';
exception when unique_violation then null; end $$;
do $$ begin
  perform public.admin_save_category(null, 'Con Espacios', 'Mal', 'Bad', null, 1::smallint);
  raise exception 'FALLO: identificador con mayúsculas o espacios';
exception when invalid_parameter_value then null; end $$;
do $$ begin
  perform public.admin_delete_category((select category_id from public.artifacts where slug = 'calculadora-de-precios'));
  raise exception 'FALLO: no se borra una categoría con artefactos';
exception when foreign_key_violation then null; end $$;
select public.admin_delete_category((select id from nueva));
select pg_temp.check(not exists (select 1 from public.categories where slug = 'musica'), 'el admin borra una categoría vacía');

-- ---------- Admin: pedidos y reembolsos ----------
select pg_temp.check((select count(*) from public.admin_list_orders('cat.comprador', 10)) = 2,
  'el admin busca pedidos por correo');
select pg_temp.check((select buyer_email from public.admin_list_orders('1b000000-0000-4000-a000-000000000001', 10)) = 'cat.comprador@example.com',
  'el admin busca un pedido por su número');
do $$ begin
  perform * from public.admin_refund_order('1b000000-0000-4000-a000-000000000002', 'No se pagó');
  raise exception 'FALLO: no se reembolsa un pedido sin pagar';
exception when invalid_parameter_value then null; end $$;
do $$ begin
  perform * from public.admin_refund_order('1b000000-0000-4000-a000-000000000001', 'no');
  raise exception 'FALLO: el motivo es obligatorio';
exception when invalid_parameter_value then null; end $$;
select pg_temp.check((select payment_intent from public.admin_refund_order('1b000000-0000-4000-a000-000000000001', 'El artefacto no funciona')) = 'pi_prueba_1',
  'el admin prepara el reembolso de un pedido pagado');
reset role;

select pg_temp.check((select count(*) from public.audit_log
  where action in ('category.create', 'category.update', 'category.delete', 'order.refund_requested')) = 4,
  'todo queda en la auditoría');

rollback;
