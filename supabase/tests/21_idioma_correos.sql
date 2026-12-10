-- C9: idioma de los correos según la cuenta.
begin;

insert into auth.users (id, email, raw_user_meta_data) values
  ('21a00000-0000-4000-a000-000000000001', 'Idioma.En@example.com', '{}'),
  ('21a00000-0000-4000-a000-000000000002', 'idioma.es@example.com', '{}');
update public.profiles set locale = 'en' where id = '21a00000-0000-4000-a000-000000000001';

create function pg_temp.check(ok boolean, msg text) returns void language plpgsql as $$
begin
  if not coalesce(ok, false) then raise exception 'FALLO: %', msg; end if;
end;
$$;

set local role service_role;
select pg_temp.check((select locale = 'en' from public.email_locales(array['idioma.en@EXAMPLE.com']) where email = 'idioma.en@example.com'),
  'el idioma de la cuenta, sin importar mayúsculas');
select pg_temp.check((select count(*) = 2 from public.email_locales(array['idioma.en@example.com', 'idioma.es@example.com', 'nadie@example.com'])),
  'sin cuenta no aparece');
reset role;

do $$ begin
  set local role authenticated;
  perform public.email_locales(array['idioma.en@example.com']);
  raise exception 'FALLO: solo el servidor lee los idiomas';
exception when insufficient_privilege then null; end $$;

rollback;
