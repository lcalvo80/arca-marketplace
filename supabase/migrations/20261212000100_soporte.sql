-- V8 (V2.0): tickets de soporte comprador ↔ creador ↔ soporte (SUP-02, SUP-03, VEN-06).
--
-- · Un caso tiene número visible, categoría, prioridad, estado
--   (open, assigned, waiting, resolved, closed), plazo (SLA) y mensajes.
-- · Lo abre una persona con sesión o, desde el formulario de contacto, alguien
--   sin cuenta (solo por el servidor, con su correo).
-- · El creador solo ve los casos de su producto que soporte comparte con él,
--   sin correo ni datos de pago de quien lo abrió; si no responde a tiempo,
--   el caso vuelve a soporte (escalado).
-- · Todo se lee y escribe con funciones: las tablas no se tocan directamente.
-- · Los plazos son una propuesta (D06): urgente 4 h, alta 24 h, normal 48 h,
--   baja 5 días; el creador, 72 h.
-- · Adjuntos: pendientes de un escaneo aislado (MOD-01); de momento no se admiten.

create type public.ticket_category as enum
  ('purchase', 'download', 'compatibility', 'security', 'tax', 'withdrawal', 'refund', 'other');
create type public.ticket_status as enum ('open', 'assigned', 'waiting', 'resolved', 'closed');
create type public.ticket_priority as enum ('low', 'normal', 'high', 'urgent');
create type public.ticket_author as enum ('requester', 'creator', 'support', 'system');

create table public.tickets (
  id uuid primary key default gen_random_uuid(),
  number bigint generated always as identity unique,
  requester_id uuid references public.profiles (id) on delete set null,
  contact_email text check (contact_email is null or contact_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  category public.ticket_category not null,
  priority public.ticket_priority not null default 'normal',
  status public.ticket_status not null default 'open',
  subject text not null check (char_length(subject) between 3 and 140),
  artifact_id uuid references public.artifacts (id) on delete set null,
  version_id uuid references public.artifact_versions (id) on delete set null,
  order_id uuid references public.orders (id) on delete set null,
  creator_id uuid references public.profiles (id) on delete set null,
  shared_with_creator boolean not null default false,
  assignee_id uuid references public.profiles (id) on delete set null,
  due_at timestamptz not null,
  creator_due_at timestamptz,
  escalated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  closed_at timestamptz,
  check (requester_id is not null or contact_email is not null)
);
create index tickets_requester_idx on public.tickets (requester_id, updated_at desc);
create index tickets_creator_idx on public.tickets (creator_id, updated_at desc) where shared_with_creator;
create index tickets_status_idx on public.tickets (status, due_at);

create table public.ticket_messages (
  id bigint generated always as identity primary key,
  ticket_id uuid not null references public.tickets (id) on delete cascade,
  author_id uuid references public.profiles (id) on delete set null,
  author_role public.ticket_author not null,
  body text not null check (char_length(body) between 1 and 5000),
  internal boolean not null default false,
  created_at timestamptz not null default now()
);
create index ticket_messages_ticket_idx on public.ticket_messages (ticket_id, created_at);

alter table public.tickets enable row level security;
alter table public.ticket_messages enable row level security;
revoke all on public.tickets, public.ticket_messages from anon, authenticated;

create trigger tickets_updated_at before update on public.tickets
  for each row execute function public.set_updated_at();

-- Plazo de respuesta por prioridad (propuesta D06).
create function public.ticket_sla(p public.ticket_priority) returns interval
language sql immutable set search_path = '' as $$
  select case p when 'urgent' then interval '4 hours' when 'high' then interval '24 hours'
                when 'normal' then interval '48 hours' else interval '5 days' end
$$;

-- ¿Qué papel tiene la persona con sesión en este caso? null = ninguno.
create function public.ticket_role(t public.tickets) returns public.ticket_author
language sql stable security definer set search_path = '' as $$
  select case
    when public.is_admin() then 'support'::public.ticket_author
    when t.requester_id = (select auth.uid()) then 'requester'::public.ticket_author
    when t.shared_with_creator and t.creator_id = (select auth.uid()) then 'creator'::public.ticket_author
  end
$$;

-- Crear un caso. Interna: la usan open_ticket y open_contact_ticket.
create function public.create_ticket(
  requester uuid, email text, cat public.ticket_category, subj text, msg text,
  artifact uuid, version uuid, ord uuid
) returns public.tickets
language plpgsql security definer set search_path = '' as $$
declare
  t public.tickets;
  creator uuid;
  prio public.ticket_priority := case when cat = 'security' then 'high' else 'normal' end;
begin
  if char_length(coalesce(trim(subj), '')) < 3 or char_length(coalesce(trim(msg), '')) < 10 then
    raise exception 'Escribe un asunto y explica qué pasa (al menos 10 caracteres)' using errcode = '22023';
  end if;
  -- Un pedido o una versión solo se enlazan si son de quien abre el caso.
  if ord is not null and not exists (select 1 from public.orders o where o.id = ord and o.buyer_id = requester) then
    ord := null;
  end if;
  if version is not null then
    select v.artifact_id into artifact from public.artifact_versions v where v.id = version;
  end if;
  if ord is not null then
    select o.artifact_id into artifact from public.orders o where o.id = ord;
  end if;
  if artifact is not null then
    select a.creator_id into creator from public.artifacts a where a.id = artifact;
  end if;

  insert into public.tickets (requester_id, contact_email, category, priority, subject,
                              artifact_id, version_id, order_id, creator_id, due_at)
  values (requester, case when requester is null then lower(trim(email)) end, cat, prio, trim(subj),
          artifact, version, ord, creator, now() + public.ticket_sla(prio))
  returning * into t;
  insert into public.ticket_messages (ticket_id, author_id, author_role, body)
  values (t.id, requester, 'requester', trim(msg));
  return t;
end;
$$;

-- Persona con sesión (desde la ayuda, la biblioteca o un pedido).
create function public.open_ticket(
  cat public.ticket_category, subj text, msg text,
  artifact uuid default null, version uuid default null, ord uuid default null
) returns table (id uuid, number bigint)
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  t public.tickets;
begin
  if me is null then
    raise exception 'No autenticado' using errcode = '42501';
  end if;
  if (select count(*) from public.tickets x
       where x.requester_id = me and x.created_at > now() - interval '1 hour') >= 5 then
    raise exception 'Has abierto muchos casos seguidos. Espera un poco.' using errcode = '53400';
  end if;
  -- Solo se enlaza un producto que la persona tiene (o es suyo).
  if artifact is not null and not exists (select 1 from public.entitlements e where e.buyer_id = me and e.artifact_id = open_ticket.artifact)
     and not exists (select 1 from public.artifacts a where a.id = open_ticket.artifact and a.creator_id = me) then
    artifact := null;
  end if;
  if version is not null and not exists (
       select 1 from public.artifact_versions v join public.entitlements e on e.artifact_id = v.artifact_id
        where v.id = open_ticket.version and e.buyer_id = me) then
    version := null;
  end if;
  t := public.create_ticket(me, null, cat, subj, msg, open_ticket.artifact, open_ticket.version, ord);
  return query select t.id, t.number;
end;
$$;

-- Formulario de contacto sin cuenta: solo desde el servidor (con límite por IP).
create function public.open_contact_ticket(email text, cat public.ticket_category, subj text, msg text)
returns table (id uuid, number bigint)
language plpgsql security definer set search_path = '' as $$
declare
  t public.tickets;
begin
  if email is null or email !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'Escribe un correo válido' using errcode = '22023';
  end if;
  t := public.create_ticket(null, email, cat, subj, msg, null, null, null);
  return query select t.id, t.number;
end;
$$;

-- Mis casos.
create function public.my_tickets()
returns table (id uuid, number bigint, subject text, category public.ticket_category,
               status public.ticket_status, updated_at timestamptz, artifact_title text)
language sql stable security definer set search_path = '' as $$
  select t.id, t.number, t.subject, t.category, t.status, t.updated_at, a.title
    from public.tickets t left join public.artifacts a on a.id = t.artifact_id
   where t.requester_id = (select auth.uid())
   order by t.updated_at desc
$$;

-- Casos de mis productos que soporte me ha pasado (VEN-06).
create function public.creator_tickets()
returns table (id uuid, number bigint, subject text, category public.ticket_category,
               status public.ticket_status, creator_due_at timestamptz, updated_at timestamptz,
               artifact_title text)
language sql stable security definer set search_path = '' as $$
  select t.id, t.number, t.subject, t.category, t.status, t.creator_due_at, t.updated_at, a.title
    from public.tickets t left join public.artifacts a on a.id = t.artifact_id
   where t.creator_id = (select auth.uid()) and t.shared_with_creator
   order by (t.status in ('resolved', 'closed')), t.creator_due_at nulls last, t.updated_at desc
$$;

-- Bandeja de soporte.
create function public.admin_tickets(only_status public.ticket_status default null)
returns table (id uuid, number bigint, subject text, category public.ticket_category,
               priority public.ticket_priority, status public.ticket_status, due_at timestamptz,
               escalated_at timestamptz, updated_at timestamptz, artifact_title text,
               assignee_name text, overdue boolean)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.require_admin();
  return query
    select t.id, t.number, t.subject, t.category, t.priority, t.status, t.due_at, t.escalated_at,
           t.updated_at, a.title, coalesce(p.display_name, p.username),
           t.status not in ('resolved', 'closed') and t.due_at < now()
      from public.tickets t
      left join public.artifacts a on a.id = t.artifact_id
      left join public.profiles p on p.id = t.assignee_id
     where only_status is null or t.status = only_status
     order by (t.status in ('resolved', 'closed')), t.escalated_at desc nulls last,
              t.priority desc, t.due_at
     limit 300;
end;
$$;

-- Un caso con su conversación, según quién lo mira. El creador no ve el
-- correo de quien lo abrió, ni el pedido, ni las notas internas.
create function public.ticket_detail(target uuid)
returns table (
  id uuid, number bigint, subject text, category public.ticket_category,
  priority public.ticket_priority, status public.ticket_status, viewer public.ticket_author,
  requester_name text, contact_email text, artifact_id uuid, artifact_title text, artifact_slug text,
  version text, order_id uuid, shared_with_creator boolean, assignee_name text,
  due_at timestamptz, creator_due_at timestamptz, escalated_at timestamptz,
  created_at timestamptz, closed_at timestamptz, messages jsonb
)
language plpgsql stable security definer set search_path = '' as $$
declare
  t public.tickets;
  viewer_role public.ticket_author;
begin
  select * into t from public.tickets x where x.id = target;
  viewer_role := public.ticket_role(t);
  if t.id is null or viewer_role is null then
    raise exception 'Caso no encontrado' using errcode = 'P0002';
  end if;
  return query
    select t.id, t.number, t.subject, t.category, t.priority, t.status, viewer_role,
           case when viewer_role = 'creator' then 'Cliente'
                else coalesce(rp.display_name, rp.username, t.contact_email) end,
           case when viewer_role = 'support' then coalesce(t.contact_email, ru.email::text) end,
           t.artifact_id, a.title, a.slug, v.version,
           case when viewer_role <> 'creator' then t.order_id end,
           t.shared_with_creator, coalesce(ap.display_name, ap.username),
           case when viewer_role = 'support' then t.due_at end,
           t.creator_due_at, t.escalated_at, t.created_at, t.closed_at,
           coalesce((
             select jsonb_agg(jsonb_build_object(
                      'id', m.id, 'role', m.author_role, 'body', m.body, 'internal', m.internal,
                      'at', m.created_at,
                      'name', case m.author_role
                                when 'support' then 'Soporte de Arca'
                                when 'system' then 'Arca'
                                when 'creator' then coalesce(cp.display_name, cp.username)
                                else case when viewer_role = 'creator' then 'Cliente'
                                          else coalesce(rp.display_name, rp.username, t.contact_email) end
                              end)
                    order by m.created_at, m.id)
               from public.ticket_messages m
               left join public.profiles cp on cp.id = m.author_id and m.author_role = 'creator'
              where m.ticket_id = t.id and (not m.internal or viewer_role = 'support')
           ), '[]'::jsonb)
      from (select 1) one
      left join public.profiles rp on rp.id = t.requester_id
      left join auth.users ru on ru.id = t.requester_id
      left join public.artifacts a on a.id = t.artifact_id
      left join public.artifact_versions v on v.id = t.version_id
      left join public.profiles ap on ap.id = t.assignee_id;
end;
$$;

-- Responder. Quien abrió el caso lo reabre si estaba resuelto; un caso
-- cerrado ya no admite mensajes. El creador responde dentro de su plazo.
create function public.reply_ticket(target uuid, msg text, internal_note boolean default false)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  t public.tickets;
  viewer_role public.ticket_author;
  next_status public.ticket_status;
begin
  select * into t from public.tickets x where x.id = target for update;
  viewer_role := public.ticket_role(t);
  if t.id is null or viewer_role is null then
    raise exception 'Caso no encontrado' using errcode = 'P0002';
  end if;
  if t.status = 'closed' then
    raise exception 'Este caso está cerrado. Abre uno nuevo si lo necesitas.' using errcode = '55000';
  end if;
  if char_length(coalesce(trim(msg), '')) < 2 then
    raise exception 'Escribe un mensaje' using errcode = '22023';
  end if;
  if internal_note and viewer_role <> 'support' then
    internal_note := false;
  end if;

  insert into public.ticket_messages (ticket_id, author_id, author_role, body, internal)
  values (t.id, (select auth.uid()), viewer_role, trim(msg), internal_note);
  if internal_note then
    return;
  end if;

  next_status := case viewer_role
    when 'requester' then case when t.assignee_id is null then 'open'::public.ticket_status else 'assigned'::public.ticket_status end
    when 'support' then 'waiting'::public.ticket_status
    else t.status end;
  update public.tickets x
     set status = next_status,
         creator_due_at = case when viewer_role = 'creator' then null else x.creator_due_at end,
         due_at = case when viewer_role = 'requester' and t.status in ('waiting', 'resolved')
                       then now() + public.ticket_sla(t.priority) else x.due_at end
   where x.id = t.id;
  if viewer_role = 'requester' and t.status = 'resolved' then
    perform public.audit('ticket.reopen', 'ticket', t.id::text, jsonb_build_object('number', t.number));
  end if;
end;
$$;

-- Gestión de soporte: estado, prioridad, asignación y compartir con el creador.
create function public.admin_update_ticket(
  target uuid, new_status public.ticket_status, new_priority public.ticket_priority,
  assign_to_me boolean, share boolean
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.require_admin();
  t public.tickets;
begin
  select * into t from public.tickets x where x.id = target for update;
  if t.id is null then
    raise exception 'Caso no encontrado' using errcode = 'P0002';
  end if;
  if share and t.creator_id is null then
    raise exception 'Este caso no está ligado a ningún producto' using errcode = '22023';
  end if;
  update public.tickets x
     set status = case when assign_to_me and new_status = 'open' then 'assigned' else new_status end,
         priority = new_priority,
         assignee_id = case when assign_to_me then me else x.assignee_id end,
         due_at = case when new_priority <> t.priority then x.created_at + public.ticket_sla(new_priority) else x.due_at end,
         shared_with_creator = share,
         creator_due_at = case
           when share and not t.shared_with_creator then now() + interval '72 hours'
           when not share then null else x.creator_due_at end,
         closed_at = case when new_status = 'closed' then coalesce(x.closed_at, now()) else null end
   where x.id = t.id;
  if share and not t.shared_with_creator then
    insert into public.ticket_messages (ticket_id, author_role, body)
    values (t.id, 'system', 'Soporte ha pedido ayuda al creador del producto.');
  end if;
  if new_status is distinct from t.status then
    insert into public.ticket_messages (ticket_id, author_role, body)
    values (t.id, 'system', 'Estado del caso: ' || case new_status
      when 'open' then 'abierto' when 'assigned' then 'en curso' when 'waiting' then 'esperando tu respuesta'
      when 'resolved' then 'resuelto' else 'cerrado' end || '.');
  end if;
  perform public.audit('ticket.update', 'ticket', t.id::text,
    jsonb_build_object('number', t.number, 'from_status', t.status, 'to_status', new_status,
                       'priority', new_priority, 'shared_with_creator', share, 'assigned_to_me', assign_to_me));
end;
$$;

-- Escalado (VEN-06): si el creador no responde a tiempo, el caso vuelve a
-- soporte con prioridad alta. Lo llama la programación horaria.
create function public.escalate_overdue_tickets() returns integer
language plpgsql security definer set search_path = '' as $$
declare
  n integer;
begin
  with due as (
    update public.tickets t
       set escalated_at = now(), creator_due_at = null,
           priority = case when t.priority in ('low', 'normal') then 'high' else t.priority end,
           status = case when t.status = 'waiting' then 'open' else t.status end
     where t.creator_due_at < now() and t.status not in ('resolved', 'closed')
    returning t.id, t.number
  ), logged as (
    insert into public.ticket_messages (ticket_id, author_role, body)
    select id, 'system', 'El creador no respondió a tiempo: soporte se encarga del caso.' from due
    returning ticket_id
  )
  select count(*) into n from logged;
  return n;
end;
$$;

-- Destinatarios de avisos por correo: solo el número del caso, sin contenido.
create function public.ticket_notify_target(target uuid)
returns table (email text, number bigint, has_account boolean, creator_email text)
language sql stable security definer set search_path = '' as $$
  select coalesce(u.email::text, t.contact_email), t.number, t.requester_id is not null,
         case when t.shared_with_creator then c.email::text end
    from public.tickets t
    left join auth.users u on u.id = t.requester_id
    left join auth.users c on c.id = t.creator_id
   where t.id = target
$$;

revoke execute on function public.ticket_sla(public.ticket_priority), public.ticket_role(public.tickets),
  public.create_ticket(uuid, text, public.ticket_category, text, text, uuid, uuid, uuid),
  public.open_ticket(public.ticket_category, text, text, uuid, uuid, uuid),
  public.open_contact_ticket(text, public.ticket_category, text, text),
  public.my_tickets(), public.creator_tickets(), public.admin_tickets(public.ticket_status),
  public.ticket_detail(uuid), public.reply_ticket(uuid, text, boolean),
  public.admin_update_ticket(uuid, public.ticket_status, public.ticket_priority, boolean, boolean),
  public.escalate_overdue_tickets(), public.ticket_notify_target(uuid)
  from public, anon, authenticated;
grant execute on function public.open_ticket(public.ticket_category, text, text, uuid, uuid, uuid),
  public.my_tickets(), public.creator_tickets(), public.admin_tickets(public.ticket_status),
  public.ticket_detail(uuid), public.reply_ticket(uuid, text, boolean),
  public.admin_update_ticket(uuid, public.ticket_status, public.ticket_priority, boolean, boolean)
  to authenticated;
grant execute on function public.open_contact_ticket(text, public.ticket_category, text, text),
  public.escalate_overdue_tickets(), public.ticket_notify_target(uuid)
  to service_role;
