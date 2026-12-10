-- D01 · Cambio de marca: Arca pasa a llamarse Glivik (glivik.com).
-- Las migraciones anteriores no se tocan (ya están aplicadas). Aquí se
-- redefine lo que la persona ve con el nombre de la marca: el remitente de
-- los mensajes de soporte y de sistema en el detalle de un caso.

create or replace function public.ticket_detail(target uuid)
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
                                when 'support' then 'Soporte de Glivik'
                                when 'system' then 'Glivik'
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
