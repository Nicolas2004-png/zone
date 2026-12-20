-- =====================================================================
-- ZONE · Migración 017 · Panel de moderación (solo administradores)
-- Pégala en Supabase → SQL Editor → Run (después de la 016).
-- Se puede ejecutar varias veces sin romper nada.
--
-- Quién es administrador: solo quien tú agregues a la tabla admins desde el SQL Editor
--   insert into public.admins (user_id) select id from public.profiles where username = 'TU_USUARIO';
-- Ninguna cuenta puede hacerse administradora desde la app.
-- Todas las funciones admin_* comprueban que quien llama sea administrador.
-- =====================================================================

create table if not exists public.admins (
  user_id    uuid primary key references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admins enable row level security;
revoke all on public.admins from anon, authenticated;

alter table public.reports add column if not exists reviewed_by uuid references public.profiles (id) on delete set null;
alter table public.reports add column if not exists resolution text check (resolution is null or char_length(resolution) <= 300);

-- ¿Soy administrador? (la app lo usa solo para mostrar u ocultar el panel; el servidor lo vuelve a comprobar siempre)
create or replace function public.am_i_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

-- ---------- Reportes pendientes (uno por contenido reportado) ----------
create or replace function public.admin_reports(p_status text default 'pending', p_limit integer default 50)
returns table (id uuid, target_type text, target_id uuid, reason text, details text, snapshot text, status text,
               created_at timestamptz, report_count bigint, reported_user_id uuid, reported_username text,
               reported_name text, media_type text, media_path text, still_exists boolean)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.am_i_admin() then raise exception 'zone_forbidden'; end if;
  return query
  select * from (
    select distinct on (r.target_type, r.target_id)
           r.id, r.target_type, r.target_id, r.reason, r.details, r.snapshot, r.status, r.created_at,
           (select count(*) from public.reports x where x.target_type = r.target_type and x.target_id = r.target_id),
           r.reported_user_id, p.username, p.display_name,
           po.media_type, po.media_path,
           case r.target_type
             when 'post'    then po.id is not null
             when 'comment' then exists (select 1 from public.comments c where c.id = r.target_id)
             when 'message' then exists (select 1 from public.messages m where m.id = r.target_id and m.deleted_at is null)
             when 'user'    then p.id is not null
             else true end
      from public.reports r
      left join public.profiles p on p.id = r.reported_user_id
      left join public.posts po on r.target_type = 'post' and po.id = r.target_id
     where r.status = p_status
     order by r.target_type, r.target_id, r.created_at desc
  ) t
  order by t.created_at desc
  limit least(greatest(p_limit, 1), 100);
end $$;

-- ---------- Resolver un reporte: 'dismiss' (sin infracción) o 'remove' (eliminar el contenido) ----------
create or replace function public.admin_resolve_report(p_id uuid, p_action text, p_note text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare r public.reports;
begin
  if not public.am_i_admin() then raise exception 'zone_forbidden'; end if;
  if p_action not in ('dismiss', 'remove') then raise exception 'zone_invalid_action'; end if;
  select * into r from public.reports where id = p_id;
  if not found then raise exception 'zone_not_found'; end if;

  if p_action = 'remove' then
    if r.target_type = 'post' then
      delete from public.posts where id = r.target_id;
    elsif r.target_type = 'comment' then
      delete from public.comments where id = r.target_id;
    elsif r.target_type = 'message' then
      update public.messages set deleted_at = now(), content = null, media_path = null, shared_post_id = null
       where id = r.target_id and deleted_at is null;
    else
      raise exception 'zone_cannot_remove';   -- usuarios y conversaciones no se eliminan desde aquí
    end if;
  end if;

  update public.reports
     set status = case when p_action = 'remove' then 'actioned' else 'reviewed' end,
         reviewed_at = now(), reviewed_by = auth.uid(),
         resolution = nullif(btrim(coalesce(p_note, '')), '')
   where target_type = r.target_type and target_id = r.target_id and status = 'pending';
end $$;

-- ---------- Solicitudes de verificación pendientes ----------
create or replace function public.admin_verifications()
returns table (id uuid, user_id uuid, username text, display_name text, photo_url text,
               category text, links text[], reason text, created_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.am_i_admin() then raise exception 'zone_forbidden'; end if;
  return query
  select v.id, v.user_id, p.username, p.display_name, p.photo_url, v.category, v.links, v.reason, v.created_at
    from public.verification_requests v join public.profiles p on p.id = v.user_id
   where v.status = 'pending'
   order by v.created_at asc
   limit 50;
end $$;

create or replace function public.admin_review_verification(p_request uuid, p_approve boolean, p_note text default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.am_i_admin() then raise exception 'zone_forbidden'; end if;
  perform public.review_verification(p_request, p_approve, p_note);
end $$;

do $$
declare f text;
begin
  foreach f in array array[
    'am_i_admin()', 'admin_reports(text, integer)', 'admin_resolve_report(uuid, text, text)',
    'admin_verifications()', 'admin_review_verification(uuid, boolean, text)'
  ] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
