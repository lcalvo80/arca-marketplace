-- Fase 9 · Categorías y reembolsos desde el panel de administración.
-- Todo pasa por funciones que comprueban que quien llama es admin y dejan
-- constancia en la auditoría.

-- ---------------------------------------------------------------------------
-- Categorías
-- ---------------------------------------------------------------------------

-- Crea (target null) o modifica una categoría. Devuelve su id.
create function public.admin_save_category(
  target smallint, new_slug text, new_name_es text, new_name_en text,
  new_icon text, new_sort_order smallint
) returns smallint
language plpgsql security definer set search_path = '' as $$
declare
  saved smallint;
  es text := btrim(coalesce(new_name_es, ''));
  en text := btrim(coalesce(new_name_en, ''));
begin
  perform public.require_admin();
  if coalesce(new_slug, '') !~ '^[a-z0-9-]{2,40}$' then
    raise exception 'El identificador va en minúsculas, sin acentos ni espacios (2 a 40 caracteres)' using errcode = '22023';
  end if;
  if char_length(es) not between 2 and 40 or char_length(en) not between 2 and 40 then
    raise exception 'Los nombres tienen de 2 a 40 caracteres' using errcode = '22023';
  end if;
  if new_icon is not null and new_icon !~ '^[a-z0-9-]{1,40}$' then
    raise exception 'Icono no válido' using errcode = '22023';
  end if;
  if exists (select 1 from public.categories c where c.slug = new_slug and c.id is distinct from target) then
    raise exception 'Ya hay una categoría con ese identificador' using errcode = '23505';
  end if;
  if target is null then
    insert into public.categories (slug, name_es, name_en, icon, sort_order)
    values (new_slug, es, en, nullif(new_icon, ''), coalesce(new_sort_order, 0))
    returning id into saved;
    perform public.audit('category.create', 'category', saved::text, jsonb_build_object('slug', new_slug));
  else
    update public.categories
       set slug = new_slug, name_es = es, name_en = en,
           icon = nullif(new_icon, ''), sort_order = coalesce(new_sort_order, sort_order)
     where id = target
    returning id into saved;
    if saved is null then
      raise exception 'Categoría no encontrada' using errcode = 'P0002';
    end if;
    perform public.audit('category.update', 'category', saved::text, jsonb_build_object('slug', new_slug));
  end if;
  return saved;
end;
$$;

-- Borra una categoría vacía. Con artefactos dentro se niega: antes hay que moverlos.
create function public.admin_delete_category(target smallint) returns void
language plpgsql security definer set search_path = '' as $$
declare
  c public.categories;
begin
  perform public.require_admin();
  select * into c from public.categories where id = target for update;
  if c.id is null then
    raise exception 'Categoría no encontrada' using errcode = 'P0002';
  end if;
  if exists (select 1 from public.artifacts a where a.category_id = target) then
    raise exception 'La categoría tiene artefactos: muévelos a otra antes de borrarla' using errcode = '23503';
  end if;
  delete from public.categories where id = target;
  perform public.audit('category.delete', 'category', target::text, jsonb_build_object('slug', c.slug));
end;
$$;

-- Las categorías se gestionan solo con las funciones de arriba (que auditan).
drop policy "Admin gestiona categorías (alta)" on public.categories;
drop policy "Admin gestiona categorías (cambios)" on public.categories;
drop policy "Admin gestiona categorías (baja)" on public.categories;
revoke insert, update, delete on public.categories from authenticated;

-- ---------------------------------------------------------------------------
-- Pedidos y reembolsos
-- ---------------------------------------------------------------------------

-- Pedidos recientes con el correo del comprador (solo admin).
create function public.admin_list_orders(search text default null, max_count integer default 100)
returns table (
  id uuid, created_at timestamptz, status public.order_status, amount_cents integer,
  platform_fee_cents integer, tax_cents integer, currency public.currency_code,
  has_payment boolean, buyer_email text, buyer_username text,
  artifact_title text, artifact_slug text
)
language plpgsql stable security definer set search_path = '' as $$
declare
  q text := nullif(btrim(coalesce(search, '')), '');
begin
  perform public.require_admin();
  return query
    select o.id, o.created_at, o.status, o.amount_cents, o.platform_fee_cents, o.tax_cents,
           o.currency, o.stripe_payment_intent_id is not null,
           u.email::text, p.username, a.title, a.slug
      from public.orders o
      join public.profiles p on p.id = o.buyer_id
      join auth.users u on u.id = o.buyer_id
      join public.artifacts a on a.id = o.artifact_id
     where q is null
        or o.id::text like lower(q) || '%'
        or u.email ilike '%' || q || '%'
        or p.username ilike '%' || q || '%'
        or a.title ilike '%' || q || '%'
     order by o.created_at desc
     limit least(greatest(coalesce(max_count, 100), 1), 500);
end;
$$;

-- Prepara el reembolso de un pedido pagado: lo valida, lo anota en la auditoría
-- y devuelve el pago de Stripe. El pedido pasa a «Reembolsado» cuando Stripe
-- confirma el reembolso por el webhook (charge.refunded).
create function public.admin_refund_order(target uuid, reason text)
returns table (payment_intent text, amount_cents integer, currency public.currency_code)
language plpgsql security definer set search_path = '' as $$
declare
  o public.orders;
  why text := btrim(coalesce(reason, ''));
begin
  perform public.require_admin();
  if char_length(why) not between 5 and 500 then
    raise exception 'Explica el motivo (de 5 a 500 caracteres)' using errcode = '22023';
  end if;
  select * into o from public.orders where id = target for update;
  if o.id is null then
    raise exception 'Pedido no encontrado' using errcode = 'P0002';
  end if;
  if o.status <> 'paid' then
    raise exception 'Solo se reembolsan pedidos pagados' using errcode = '22023';
  end if;
  if o.amount_cents = 0 or o.stripe_payment_intent_id is null then
    raise exception 'Este pedido no tiene un pago de Stripe que reembolsar' using errcode = '22023';
  end if;
  perform public.audit('order.refund_requested', 'order', o.id::text, jsonb_build_object('reason', why));
  return query select o.stripe_payment_intent_id, o.amount_cents, o.currency;
end;
$$;

revoke execute on function
  public.admin_save_category(smallint, text, text, text, text, smallint),
  public.admin_delete_category(smallint),
  public.admin_list_orders(text, integer),
  public.admin_refund_order(uuid, text)
  from public, anon;
grant execute on function
  public.admin_save_category(smallint, text, text, text, text, smallint),
  public.admin_delete_category(smallint),
  public.admin_list_orders(text, integer),
  public.admin_refund_order(uuid, text)
  to authenticated;
