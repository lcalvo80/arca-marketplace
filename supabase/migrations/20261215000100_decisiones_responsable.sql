-- Decisiones del responsable del 9/12/2026 (ADR 0009).
-- · D04: comisión general del 20 % (antes 15 %).
-- · D02: combinaciones de compatibilidad que se prueban: Claude.ai web y
--   Claude Code, en los planes Free y Pro.
-- · D06: plazos de primera respuesta de soporte: urgente 24 h, normal 72 h
--   (alta 48 h y baja 5 días quedan entre medias).

-- ---------- D04: comisión general ----------
alter table public.platform_settings alter column default_fee_bps set default 2000;
update public.platform_settings set default_fee_bps = 2000 where default_fee_bps = 1500;

-- ---------- D02: combinaciones de compatibilidad ----------
insert into public.compatibility_targets (client, plan, sort_order) values
  ('Claude.ai web', 'Free', 0),
  ('Claude.ai web', 'Pro', 1),
  ('Claude Code', 'Free', 2),
  ('Claude Code', 'Pro', 3)
on conflict (client, plan, import_mode) do nothing;

-- ---------- D06: plazos de soporte ----------
create or replace function public.ticket_sla(p public.ticket_priority) returns interval
language sql immutable set search_path = '' as $$
  select case p when 'urgent' then interval '24 hours' when 'high' then interval '48 hours'
                when 'normal' then interval '72 hours' else interval '5 days' end
$$;
