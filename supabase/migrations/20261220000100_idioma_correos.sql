-- C9: cada correo sale en el idioma que la persona eligió en su cuenta.
-- Dada una lista de correos, devuelve el idioma de cada cuenta. Quien no tiene
-- cuenta (p. ej., contacto sin registro) no aparece y recibe el español.
create function public.email_locales(emails text[])
returns table (email text, locale text)
language sql stable security definer set search_path = '' as $$
  select lower(u.email), p.locale
    from auth.users u join public.profiles p on p.id = u.id
   where lower(u.email) = any (select lower(e) from unnest(emails) e)
$$;

revoke execute on function public.email_locales(text[]) from public, anon, authenticated;
grant execute on function public.email_locales(text[]) to service_role;
