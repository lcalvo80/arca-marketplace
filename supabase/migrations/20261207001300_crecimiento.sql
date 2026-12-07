-- Fase 7 · Crecimiento: contador de la lista de espera y referidos.

-- Número de personas apuntadas (sin revelar quiénes).
create function public.waitlist_count() returns bigint
language sql stable security definer set search_path = '' as $$
  select count(*) from public.waitlist;
$$;
revoke execute on function public.waitlist_count() from public;
grant execute on function public.waitlist_count() to anon, authenticated;

-- Quién invitó a cada usuario (enlace con ?ref=<usuario>). No es público.
alter table public.profiles
  add column referred_by uuid references public.profiles (id) on delete set null;

create index profiles_referred_by_idx on public.profiles (referred_by)
  where referred_by is not null;

-- Lo llama el servidor al volver del login. Solo apunta el referido si la
-- cuenta es nueva (menos de 1 hora), aún no tiene y no se refiere a sí misma.
create function public.set_referrer(target uuid, ref_username text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  referrer uuid;
begin
  select id into referrer from public.profiles
   where username = lower(ref_username) and blocked_at is null;
  if referrer is null or referrer = target then
    return false;
  end if;
  update public.profiles p
     set referred_by = referrer
   where p.id = target
     and p.referred_by is null
     and p.created_at > now() - interval '1 hour';
  return found;
end;
$$;
revoke execute on function public.set_referrer(uuid, text) from public, anon, authenticated;
grant execute on function public.set_referrer(uuid, text) to service_role;

-- Cuántas personas llegaron con mi enlace: cuentas nuevas y altas en la lista.
create function public.my_referrals()
returns table (signups bigint, waitlist bigint)
language sql stable security definer set search_path = '' as $$
  select
    (select count(*) from public.profiles where referred_by = (select auth.uid())),
    (select count(*) from public.waitlist w
       join public.profiles me on me.id = (select auth.uid())
      where w.utm ->> 'ref' = me.username);
$$;
revoke execute on function public.my_referrals() from public, anon;
grant execute on function public.my_referrals() to authenticated;
