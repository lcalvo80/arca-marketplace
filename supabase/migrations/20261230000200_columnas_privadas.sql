-- B-02, B-04 y B-09 (auditoría 30/12/2026): cada uno lee solo lo que necesita.

-- ---------------------------------------------------------------------------
-- B-02 · El enlace de Claude de un producto de pago se entrega tras comprar
-- (SPEC, entrega). Cualquiera podía leerlo en la ficha y por la API. Tampoco
-- hacen falta en público los motivos de rechazo o suspensión.
-- Leer pasa a ser por columnas; escribir no cambia.
-- ---------------------------------------------------------------------------
revoke select on public.artifacts from anon, authenticated;
do $$
declare cols text;
begin
  select string_agg(quote_ident(column_name), ', ' order by ordinal_position) into cols
    from information_schema.columns
   where table_schema = 'public' and table_name = 'artifacts'
     and column_name not in ('claude_share_url', 'rejection_reason', 'suspension_reason');
  execute format('grant select (%s) on public.artifacts to anon, authenticated', cols);
end $$;

-- Lo privado de unos artefactos: solo su creador o moderación. Lo ajeno no aparece.
create function public.artifact_private_fields(artifacts uuid[])
returns table (id uuid, claude_share_url text, rejection_reason text)
language sql stable security definer set search_path = '' as $$
  select a.id, a.claude_share_url, a.rejection_reason
    from public.artifacts a
   where a.id = any(artifacts)
     and (a.creator_id = (select auth.uid()) or (select public.has_staff('moderator')))
$$;
revoke execute on function public.artifact_private_fields(uuid[]) from public, anon;
grant execute on function public.artifact_private_fields(uuid[]) to authenticated;

-- El enlace público de la ficha: solo si el producto es gratuito y está publicado.
create function public.free_share_link(target uuid) returns text
language sql stable security definer set search_path = '' as $$
  select a.claude_share_url from public.artifacts a
   where a.id = target and a.status = 'approved' and a.price_cents = 0
$$;
revoke execute on function public.free_share_link(uuid) from public;
grant execute on function public.free_share_link(uuid) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- B-04 · El creador veía el pedido entero (quién compró, códigos de Stripe,
-- dirección de pago). Ahora recibe solo fecha, estado e importes.
-- ---------------------------------------------------------------------------
drop policy "Comprador, creador del artefacto o admin ven el pedido" on public.orders;
create policy "Comprador o admin ven el pedido" on public.orders
  for select to authenticated
  using (buyer_id = (select auth.uid()) or (select public.is_admin()));

create function public.my_sales(since timestamptz)
returns table (id uuid, artifact_id uuid, artifact_title text, amount_cents integer, tax_cents integer,
               platform_fee_cents integer, refunded_cents integer, currency public.currency_code,
               status public.order_status, created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select o.id, o.artifact_id, a.title, o.amount_cents, o.tax_cents, o.platform_fee_cents,
         o.refunded_cents, o.currency, o.status, o.created_at
    from public.orders o join public.artifacts a on a.id = o.artifact_id
   where a.creator_id = (select auth.uid()) and o.created_at >= since
   order by o.created_at desc
   limit 2000
$$;
revoke execute on function public.my_sales(timestamptz) from public, anon;
grant execute on function public.my_sales(timestamptz) to authenticated;

-- ---------------------------------------------------------------------------
-- El estado de cobros de cada creador no es público: usa my_payout_status().
-- ---------------------------------------------------------------------------
revoke select (charges_enabled, payouts_enabled) on public.profiles from anon, authenticated;

-- ---------------------------------------------------------------------------
-- B-09 · Lista de espera y encuesta: solo desde el servidor, que aplica el
-- límite por visitante. Con la clave pública se podían dar altas sin límite.
-- ---------------------------------------------------------------------------
drop policy "Apuntarse a la lista de espera" on public.waitlist;
revoke insert on public.waitlist from anon, authenticated;
revoke insert (email, role_interest, source, utm) on public.waitlist from anon, authenticated;
grant insert (email, role_interest, source, utm) on public.waitlist to service_role;

drop policy "Responder la encuesta de la lista de espera" on public.waitlist_survey;
revoke insert (role_interest, categories, price_band, comment, source)
  on public.waitlist_survey from anon, authenticated;
grant insert (role_interest, categories, price_band, comment, source)
  on public.waitlist_survey to service_role;
