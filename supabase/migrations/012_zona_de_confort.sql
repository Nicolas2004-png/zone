-- =====================================================================
-- ZONE · Migración 012 · Zona de confort
-- Una publicación puede llevar una categoría de la Zona de confort (opcional).
--   * Sin categoría  -> publicación normal (solo feed).
--   * Con categoría  -> sale en el feed Y en la pestaña Zona.
-- Reglas que aplica la BASE DE DATOS (no solo la app):
--   * La categoría debe ser una de las permitidas.
--   * Para publicar en Zona hay que declarar que la obra es propia o que se tiene permiso
--     (comfort_original = true). Es un compromiso registrado, no una detección automática.
--   * Dibujo, fotografía y manualidades exigen foto o video (no solo texto).
--   * La categoría no se puede cambiar después de publicar.
--   * Nuevo motivo de reporte: "copyright" (contenido robado / sin permiso).
-- Es seguro ejecutarla más de una vez. Lo ya publicado queda "sin categoría".
-- =====================================================================

alter table public.posts
  add column if not exists comfort_category text,
  add column if not exists comfort_original boolean not null default false;

alter table public.posts drop constraint if exists posts_comfort_check;
alter table public.posts add constraint posts_comfort_check check (
  comfort_category is null
  or (comfort_category in ('drawing', 'photography', 'writing', 'crafts', 'ideas', 'other') and comfort_original)
);

alter table public.posts drop constraint if exists posts_comfort_media_check;
alter table public.posts add constraint posts_comfort_media_check check (
  comfort_category is null
  or comfort_category not in ('drawing', 'photography', 'crafts')
  or media_type <> 'text'
);

create index if not exists posts_comfort_idx
  on public.posts (comfort_category, created_at desc) where comfort_category is not null;
create index if not exists posts_comfort_all_idx
  on public.posts (created_at desc) where comfort_category is not null;

-- Solo se pueden escribir al crear (no hay permiso de UPDATE sobre estas columnas).
grant insert (comfort_category, comfort_original) on public.posts to authenticated;

-- ---------- Reportes: motivo "copyright" ----------
alter table public.reports drop constraint if exists reports_reason_check;
alter table public.reports add constraint reports_reason_check check (reason in
  ('spam', 'harassment', 'hate', 'violence', 'nudity', 'self_harm', 'scam', 'impersonation', 'copyright', 'other'));

create or replace function public.create_report(
  p_type text, p_target uuid, p_reason text, p_details text default null
) returns void language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_owner uuid;
  v_snap text;
  v_found boolean := false;
  v_today int;
begin
  if v_uid is null then raise exception 'zone_not_authenticated'; end if;
  if p_reason not in ('spam', 'harassment', 'hate', 'violence', 'nudity', 'self_harm', 'scam', 'impersonation', 'copyright', 'other') then
    raise exception 'zone_invalid_reason';
  end if;

  select count(*) into v_today from public.reports
   where reporter_id = v_uid and created_at > now() - interval '24 hours';
  if v_today >= 20 then raise exception 'zone_rate_limited'; end if;

  if p_type = 'user' then
    select id into v_owner from public.profiles where id = p_target;
    v_found := found;
  elsif p_type = 'post' then
    select po.user_id, left(po.description, 1000) into v_owner, v_snap
      from public.posts po
     where po.id = p_target and public.can_view_post(v_uid, po.user_id, po.visibility);
    v_found := found;
  elsif p_type = 'comment' then
    select c.user_id, left(c.content, 1000) into v_owner, v_snap
      from public.comments c join public.posts po on po.id = c.post_id
     where c.id = p_target and public.can_view_post(v_uid, po.user_id, po.visibility);
    v_found := found;
  elsif p_type = 'message' then
    select m.sender_id, left(m.content, 1000) into v_owner, v_snap
      from public.messages m
     where m.id = p_target and m.deleted_at is null and public.is_conversation_member(m.conversation_id, v_uid);
    v_found := found;
  elsif p_type = 'conversation' then
    select c.created_by into v_owner from public.conversations c
     where c.id = p_target and public.is_conversation_member(c.id, v_uid);
    v_found := found;
  else
    raise exception 'zone_invalid_target';
  end if;

  if not v_found then raise exception 'zone_not_found'; end if;
  if p_type <> 'conversation' and v_owner = v_uid then raise exception 'zone_self'; end if;

  insert into public.reports (reporter_id, target_type, target_id, reported_user_id, reason, details, snapshot)
  values (v_uid, p_type, p_target, v_owner, p_reason, nullif(btrim(coalesce(p_details, '')), ''), v_snap)
  on conflict (reporter_id, target_type, target_id) do nothing;
end $$;

revoke all on function public.create_report(text, uuid, text, text) from public, anon;
grant execute on function public.create_report(text, uuid, text, text) to authenticated;
