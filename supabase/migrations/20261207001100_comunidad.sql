-- Fase 7 (comunidad): respuesta del creador a cada valoración, avisos de
-- versión nueva y reglas más estrictas para valorar.

-- ---------------------------------------------------------------------------
-- Valoraciones: solo quien tiene el artefacto y no es su creador. Una respuesta
-- del creador por valoración, que solo él escribe (con reply_to_review).
-- ---------------------------------------------------------------------------
alter table public.reviews
  add column updated_at timestamptz,
  add column creator_reply text check (char_length(creator_reply) between 1 and 2000),
  add column creator_reply_at timestamptz;

drop policy "Solo compradores valoran" on public.reviews;
create policy "Solo compradores valoran" on public.reviews
  for insert to authenticated
  with check (
    buyer_id = (select auth.uid())
    and (select public.has_entitlement(artifact_id))
    and not (select public.owns_artifact(artifact_id))
  );

-- Al editar la valoración se anota la fecha. La respuesta del creador se mantiene.
create function public.reviews_touch() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.rating is distinct from old.rating or new.body is distinct from old.body then
    new.updated_at := now();
  end if;
  return new;
end;
$$;
create trigger reviews_touch before update on public.reviews
  for each row execute function public.reviews_touch();

create function public.reply_to_review(target uuid, reply text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  clean text := nullif(btrim(coalesce(reply, '')), '');
begin
  if not exists (
    select 1 from public.reviews r join public.artifacts a on a.id = r.artifact_id
     where r.id = target and a.creator_id = (select auth.uid())
  ) then
    raise exception 'Solo el creador del artefacto puede responder' using errcode = '42501';
  end if;
  if public.is_blocked() then
    raise exception 'Tu cuenta está bloqueada' using errcode = '42501';
  end if;
  if char_length(clean) > 2000 then
    raise exception 'La respuesta es demasiado larga' using errcode = '22023';
  end if;
  update public.reviews
     set creator_reply = clean, creator_reply_at = case when clean is null then null else now() end
   where id = target;
end;
$$;

-- ---------------------------------------------------------------------------
-- «Avísame cuando haya versión nueva». Privado, como los favoritos.
-- ---------------------------------------------------------------------------
create table public.version_alerts (
  user_id uuid not null references public.profiles (id) on delete cascade,
  artifact_id uuid not null references public.artifacts (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, artifact_id)
);
create index version_alerts_artifact_idx on public.version_alerts (artifact_id);
alter table public.version_alerts enable row level security;
revoke all on public.version_alerts from anon, authenticated;
grant select, insert, delete on public.version_alerts to authenticated;

create policy "Mis avisos" on public.version_alerts
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Pedir aviso" on public.version_alerts
  for insert to authenticated
  with check (user_id = (select auth.uid()) and (select public.can_view_artifact(artifact_id)));
create policy "Quitar aviso" on public.version_alerts
  for delete to authenticated using (user_id = (select auth.uid()));

revoke execute on function public.reply_to_review(uuid, text) from public, anon;
grant execute on function public.reply_to_review(uuid, text) to authenticated;
