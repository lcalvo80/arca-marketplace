-- Fase 2 · Seguridad: RLS en todas las tablas y permisos por columna.
-- Regla general: lo que no se permite aquí, solo lo hace el servidor con service_role.

alter table public.profiles enable row level security;
alter table public.platform_settings enable row level security;
alter table public.categories enable row level security;
alter table public.artifacts enable row level security;
alter table public.artifact_versions enable row level security;
alter table public.artifact_media enable row level security;
alter table public.orders enable row level security;
alter table public.entitlements enable row level security;
alter table public.reviews enable row level security;
alter table public.favorites enable row level security;
alter table public.reports enable row level security;
alter table public.downloads enable row level security;
alter table public.waitlist enable row level security;
alter table public.audit_log enable row level security;

-- Partimos de cero: Supabase da todos los permisos por defecto a anon y authenticated.
revoke all on all tables in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;

-- Funciones que la app puede llamar por RPC o que usan las políticas.
grant execute on function public.is_admin(), public.is_creator(), public.can_view_artifact(uuid),
  public.owns_artifact(uuid), public.has_entitlement(uuid) to anon, authenticated;
grant execute on function public.become_creator(), public.claim_free_artifact(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- profiles: perfil público legible por todos; cada uno edita sus datos públicos.
-- stripe_account_id, custom_fee_bps y country no son legibles desde el cliente.
-- ---------------------------------------------------------------------------
grant select (id, username, display_name, avatar_url, bio, website, social_links, role,
  payouts_enabled, charges_enabled, is_founding_creator, creator_since, created_at)
  on public.profiles to anon, authenticated;
grant update (username, display_name, avatar_url, bio, website, social_links, country)
  on public.profiles to authenticated;

create policy "Perfiles visibles para todos" on public.profiles
  for select to anon, authenticated using (true);
create policy "Cada usuario edita su perfil" on public.profiles
  for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- platform_settings: lectura pública (comisiones transparentes); escribe el admin.
-- ---------------------------------------------------------------------------
grant select on public.platform_settings to anon, authenticated;
grant update (default_fee_bps, founding_fee_bps, founding_creator_limit, founding_period_days, founding_until)
  on public.platform_settings to authenticated;

create policy "Ajustes visibles" on public.platform_settings
  for select to anon, authenticated using (true);
create policy "Solo admin cambia ajustes" on public.platform_settings
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- ---------------------------------------------------------------------------
-- categories
-- ---------------------------------------------------------------------------
grant select on public.categories to anon, authenticated;
grant insert, update, delete on public.categories to authenticated;

create policy "Categorías visibles" on public.categories
  for select to anon, authenticated using (true);
create policy "Admin gestiona categorías (alta)" on public.categories
  for insert to authenticated with check ((select public.is_admin()));
create policy "Admin gestiona categorías (cambios)" on public.categories
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Admin gestiona categorías (baja)" on public.categories
  for delete to authenticated using ((select public.is_admin()));

-- ---------------------------------------------------------------------------
-- artifacts: públicos si están aprobados; el creador ve y edita los suyos.
-- Contadores, valoraciones y búsqueda los calcula la base de datos.
-- ---------------------------------------------------------------------------
grant select on public.artifacts to anon, authenticated;
grant insert (creator_id, slug, title, tagline, description_md, category_id, tags, price_cents,
  currency, license_type, requirements_md, status, cover_path, demo_path, claude_share_url)
  on public.artifacts to authenticated;
grant update (slug, title, tagline, description_md, category_id, tags, price_cents, currency,
  license_type, requirements_md, status, rejection_reason, cover_path, demo_path, claude_share_url)
  on public.artifacts to authenticated;
grant delete on public.artifacts to authenticated;

create policy "Artefactos aprobados, propios o admin" on public.artifacts
  for select to anon, authenticated
  using (status = 'approved' or creator_id = (select auth.uid()) or (select public.is_admin()));
create policy "Creadores crean sus artefactos" on public.artifacts
  for insert to authenticated
  with check (creator_id = (select auth.uid()) and (select public.is_creator()));
create policy "Creador o admin editan" on public.artifacts
  for update to authenticated
  using (creator_id = (select auth.uid()) or (select public.is_admin()))
  with check (creator_id = (select auth.uid()) or (select public.is_admin()));
create policy "Creador borra sus borradores" on public.artifacts
  for delete to authenticated
  using (creator_id = (select auth.uid()) and status = 'draft');

-- ---------------------------------------------------------------------------
-- artifact_versions y artifact_media: visibles si el artefacto lo es; escribe su creador.
-- ---------------------------------------------------------------------------
grant select on public.artifact_versions to anon, authenticated;
grant insert (artifact_id, version, file_path, file_size, sha256, changelog_md, instructions_md, is_current)
  on public.artifact_versions to authenticated;
grant update (changelog_md, instructions_md, is_current) on public.artifact_versions to authenticated;

create policy "Versiones visibles" on public.artifact_versions
  for select to anon, authenticated using ((select public.can_view_artifact(artifact_id)));
create policy "Creador añade versiones" on public.artifact_versions
  for insert to authenticated with check ((select public.owns_artifact(artifact_id)));
create policy "Creador edita versiones" on public.artifact_versions
  for update to authenticated
  using ((select public.owns_artifact(artifact_id))) with check ((select public.owns_artifact(artifact_id)));

grant select on public.artifact_media to anon, authenticated;
grant insert, update, delete on public.artifact_media to authenticated;

create policy "Medios visibles" on public.artifact_media
  for select to anon, authenticated using ((select public.can_view_artifact(artifact_id)));
create policy "Creador añade medios" on public.artifact_media
  for insert to authenticated with check ((select public.owns_artifact(artifact_id)));
create policy "Creador edita medios" on public.artifact_media
  for update to authenticated
  using ((select public.owns_artifact(artifact_id))) with check ((select public.owns_artifact(artifact_id)));
create policy "Creador borra medios" on public.artifact_media
  for delete to authenticated using ((select public.owns_artifact(artifact_id)));

-- ---------------------------------------------------------------------------
-- orders: solo lectura (los escribe el webhook de Stripe con service_role).
-- ---------------------------------------------------------------------------
grant select on public.orders to authenticated;

create policy "Comprador, creador del artefacto o admin ven el pedido" on public.orders
  for select to authenticated
  using (buyer_id = (select auth.uid()) or (select public.owns_artifact(artifact_id)) or (select public.is_admin()));

-- ---------------------------------------------------------------------------
-- entitlements: cada uno ve los suyos. Se crean por webhook o claim_free_artifact().
-- ---------------------------------------------------------------------------
grant select on public.entitlements to authenticated;

create policy "Ver mis accesos" on public.entitlements
  for select to authenticated using (buyer_id = (select auth.uid()) or (select public.is_admin()));

-- ---------------------------------------------------------------------------
-- reviews: públicas si el artefacto es visible; solo valora quien tiene acceso.
-- ---------------------------------------------------------------------------
grant select on public.reviews to anon, authenticated;
grant insert (artifact_id, buyer_id, rating, body) on public.reviews to authenticated;
grant update (rating, body) on public.reviews to authenticated;
grant delete on public.reviews to authenticated;

create policy "Valoraciones visibles" on public.reviews
  for select to anon, authenticated using ((select public.can_view_artifact(artifact_id)));
create policy "Solo compradores valoran" on public.reviews
  for insert to authenticated
  with check (buyer_id = (select auth.uid()) and (select public.has_entitlement(artifact_id)));
create policy "Editar mi valoración" on public.reviews
  for update to authenticated
  using (buyer_id = (select auth.uid())) with check (buyer_id = (select auth.uid()));
create policy "Borrar mi valoración o admin" on public.reviews
  for delete to authenticated using (buyer_id = (select auth.uid()) or (select public.is_admin()));

-- ---------------------------------------------------------------------------
-- favorites: privados.
-- ---------------------------------------------------------------------------
grant select, insert, delete on public.favorites to authenticated;

create policy "Mis favoritos" on public.favorites
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Añadir favorito" on public.favorites
  for insert to authenticated
  with check (user_id = (select auth.uid()) and (select public.can_view_artifact(artifact_id)));
create policy "Quitar favorito" on public.favorites
  for delete to authenticated using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- reports: cualquiera con sesión reporta; el admin gestiona.
-- ---------------------------------------------------------------------------
grant select on public.reports to authenticated;
grant insert (reporter_id, artifact_id, reason, details) on public.reports to authenticated;
grant update (status, resolved_by) on public.reports to authenticated;

create policy "Ver mis reportes o admin" on public.reports
  for select to authenticated using (reporter_id = (select auth.uid()) or (select public.is_admin()));
create policy "Reportar" on public.reports
  for insert to authenticated
  with check (reporter_id = (select auth.uid()) and (select public.can_view_artifact(artifact_id)));
create policy "Admin gestiona reportes" on public.reports
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- ---------------------------------------------------------------------------
-- downloads: el servidor registra; cada uno ve las suyas.
-- ---------------------------------------------------------------------------
grant select on public.downloads to authenticated;

create policy "Mis descargas" on public.downloads
  for select to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));

-- ---------------------------------------------------------------------------
-- waitlist: alta anónima, sin lectura desde el cliente.
-- ---------------------------------------------------------------------------
grant insert (email, role_interest, source, utm) on public.waitlist to anon, authenticated;

create policy "Apuntarse a la lista de espera" on public.waitlist
  for insert to anon, authenticated with check (true);

-- ---------------------------------------------------------------------------
-- audit_log: solo el admin lee; escribe el servidor.
-- ---------------------------------------------------------------------------
grant select on public.audit_log to authenticated;

create policy "Admin lee la auditoría" on public.audit_log
  for select to authenticated using ((select public.is_admin()));

-- Las tablas futuras no heredan permisos automáticos: cada migración los concede a mano.
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;
