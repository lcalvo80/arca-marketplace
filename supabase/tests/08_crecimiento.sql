-- Fase 7: contador de la lista de espera y referidos.
begin;

insert into auth.users (id, email, raw_user_meta_data) values
  ('d2000000-0000-4000-a000-000000000001', 'invita@example.com', '{"user_name":"invita"}'),
  ('d2000000-0000-4000-a000-000000000002', 'nueva@example.com', '{}'),
  ('d2000000-0000-4000-a000-000000000003', 'antigua@example.com', '{}');
update public.profiles set username = 'invita' where id = 'd2000000-0000-4000-a000-000000000001';
update public.profiles set created_at = now() - interval '2 days' where id = 'd2000000-0000-4000-a000-000000000003';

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

-- ---------- Lista de espera ----------
set local role service_role;
insert into public.waitlist (email, source, utm) values
  ('a@example.com', 'waitlist', '{"ref":"invita","utm_source":"x"}'),
  ('b@example.com', 'home', '{}');
reset role;
set local role anon;
select pg_temp.check(public.waitlist_count() >= 2, 'el contador funciona para visitantes');
do $$ begin
  perform email from public.waitlist;
  raise exception 'FALLO: nadie lee la lista de espera';
exception when insufficient_privilege then null; end $$;
reset role;

-- ---------- Referidos ----------
select pg_temp.as_user('d2000000-0000-4000-a000-000000000002');
do $$ begin
  perform public.set_referrer(auth.uid(), 'invita');
  raise exception 'FALLO: un usuario no se asigna referido';
exception when insufficient_privilege then null; end $$;
do $$ begin
  perform referred_by from public.profiles;
  raise exception 'FALLO: el referido no es público';
exception when insufficient_privilege then null; end $$;
reset role;

set local role service_role;
select pg_temp.check(public.set_referrer('d2000000-0000-4000-a000-000000000002', 'INVITA'), 'cuenta nueva con enlace');
select pg_temp.check(not public.set_referrer('d2000000-0000-4000-a000-000000000002', 'invita'), 'no se cambia después');
select pg_temp.check(not public.set_referrer('d2000000-0000-4000-a000-000000000003', 'invita'), 'cuentas antiguas no');
select pg_temp.check(not public.set_referrer('d2000000-0000-4000-a000-000000000001', 'invita'), 'nadie se refiere a sí mismo');
select pg_temp.check(not public.set_referrer('d2000000-0000-4000-a000-000000000003', 'no-existe'), 'usuario desconocido');
reset role;

select pg_temp.as_user('d2000000-0000-4000-a000-000000000001');
select pg_temp.check((select signups = 1 and waitlist = 1 from public.my_referrals()), 'cuenta sus referidos');
reset role;
select pg_temp.as_user('d2000000-0000-4000-a000-000000000002');
select pg_temp.check((select signups = 0 and waitlist = 0 from public.my_referrals()), 'cada uno ve solo los suyos');
reset role;

rollback;
