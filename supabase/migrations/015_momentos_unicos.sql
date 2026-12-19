-- =====================================================================
-- ZONE · Migración 015 · Momentos Únicos (historias de 24 horas)
-- Pégala en Supabase → SQL Editor → Run (después de la 014).
-- Se puede ejecutar varias veces sin romper nada.
--
-- Reglas:
--  * Foto, video corto o texto con fondo de color. Duran 24 horas.
--  * La app NO escribe en las tablas: todo pasa por funciones (RPC) que revisan permisos.
--  * Los ve quien pueda ver el contenido de esa persona (respeta bloqueos y cuentas privadas).
--  * Solo quien lo publicó puede ver quién lo vio y con qué reaccionó.
-- Archivos: bucket público "moments", carpeta {uid}/{archivo}. Los vencidos los limpia la app
-- de su autor al abrir ZONE (Supabase no permite borrar archivos de forma segura desde SQL).
-- =====================================================================

create table if not exists public.moments (
  id         uuid primary key default gen_random_uuid(),
  author_id  uuid not null references public.profiles (id) on delete cascade,
  kind       text not null check (kind in ('image', 'video', 'text')),
  media_path text check (media_path is null or char_length(media_path) <= 300),
  content    text check (content is null or char_length(content) <= 200),
  bg         text check (bg is null or bg in ('zone', 'rose', 'sky', 'sun', 'violet', 'mint')),
  created_at timestamptz not null default clock_timestamp(),
  expires_at timestamptz not null default (clock_timestamp() + interval '24 hours'),
  constraint moment_media check (
    (kind = 'text' and media_path is null and char_length(btrim(coalesce(content, ''))) > 0 and bg is not null)
    or (kind in ('image', 'video') and media_path is not null)
  )
);
create index if not exists moments_author_idx on public.moments (author_id, created_at desc);
create index if not exists moments_expires_idx on public.moments (expires_at);

create table if not exists public.moment_views (
  moment_id uuid not null references public.moments (id) on delete cascade,
  viewer_id uuid not null references public.profiles (id) on delete cascade,
  viewed_at timestamptz not null default now(),
  primary key (moment_id, viewer_id)
);
create index if not exists moment_views_viewer_idx on public.moment_views (viewer_id);

create table if not exists public.moment_reactions (
  moment_id uuid not null references public.moments (id) on delete cascade,
  user_id   uuid not null references public.profiles (id) on delete cascade,
  emoji     text not null check (emoji in ('💚', '🔥', '😮', '😂')),
  created_at timestamptz not null default now(),
  primary key (moment_id, user_id)
);

-- Tablas cerradas: nadie las toca directamente.
alter table public.moments enable row level security;
alter table public.moment_views enable row level security;
alter table public.moment_reactions enable row level security;
revoke all on public.moments, public.moment_views, public.moment_reactions from anon, authenticated;

-- ---------- Publicar ----------
create or replace function public.create_moment(
  p_kind text, p_media_path text default null, p_content text default null, p_bg text default null
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_id uuid;
  v_text text := nullif(btrim(coalesce(p_content, '')), '');
begin
  if v_uid is null then raise exception 'zone_not_authenticated'; end if;
  if p_kind not in ('image', 'video', 'text') then raise exception 'zone_invalid_moment'; end if;
  if p_kind = 'text' then
    if v_text is null or p_bg is null then raise exception 'zone_invalid_moment'; end if;
    p_media_path := null;
  else
    if p_media_path is null or p_media_path not like v_uid::text || '/%' or p_media_path like '%..%' then
      raise exception 'zone_invalid_media';
    end if;
    p_bg := null;
  end if;
  if (select count(*) from public.moments where author_id = v_uid and expires_at > now()) >= 20 then
    raise exception 'zone_moment_limit';
  end if;
  -- limpieza de los vencidos hace más de un día (por si el proceso automático no está activo)
  delete from public.moments where author_id = v_uid and expires_at < now() - interval '1 day';

  insert into public.moments (author_id, kind, media_path, content, bg)
  values (v_uid, p_kind, p_media_path, v_text, p_bg)
  returning id into v_id;
  return v_id;
end $$;

-- ---------- Borrar uno propio (devuelve la ruta del archivo para que la app lo borre) ----------
create or replace function public.delete_moment(p_id uuid)
returns text language plpgsql security definer set search_path = '' as $$
declare v_path text;
begin
  delete from public.moments where id = p_id and author_id = auth.uid() returning media_path into v_path;
  return v_path;
end $$;

-- ---------- Fila de Inicio: yo + las personas que sigo ----------
create or replace function public.moments_feed()
returns table (author_id uuid, username text, display_name text, photo_url text, is_verified boolean,
               moment_count bigint, unseen_count bigint, latest_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select p.id, p.username, p.display_name, p.photo_url, p.is_verified,
         count(*),
         count(*) filter (where v.viewer_id is null and m.author_id <> auth.uid()),
         max(m.created_at)
    from public.moments m
    join public.profiles p on p.id = m.author_id
    left join public.moment_views v on v.moment_id = m.id and v.viewer_id = auth.uid()
   where auth.uid() is not null
     and m.expires_at > now()
     and (m.author_id = auth.uid()
          or exists (select 1 from public.follows f where f.follower_id = auth.uid() and f.following_id = m.author_id))
     and public.can_view_content(auth.uid(), m.author_id)
   group by p.id
   order by (p.id = auth.uid()) desc,
            (count(*) filter (where v.viewer_id is null and m.author_id <> auth.uid()) > 0) desc,
            max(m.created_at) desc
   limit 60;
$$;

-- ---------- Descubrir: personas con cuenta pública que aún no sigo ----------
create or replace function public.moments_discover()
returns table (author_id uuid, username text, display_name text, photo_url text, is_verified boolean,
               moment_count bigint, latest_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select p.id, p.username, p.display_name, p.photo_url, p.is_verified, count(*), max(m.created_at)
    from public.moments m
    join public.profiles p on p.id = m.author_id
   where auth.uid() is not null
     and m.expires_at > now()
     and not p.is_private
     and m.author_id <> auth.uid()
     and not exists (select 1 from public.follows f where f.follower_id = auth.uid() and f.following_id = m.author_id)
     and public.can_view_content(auth.uid(), m.author_id)
   group by p.id
   order by max(m.created_at) desc
   limit 20;
$$;

-- ---------- Los Momentos activos de una persona (para el visor) ----------
create or replace function public.author_moments(p_author uuid)
returns table (id uuid, author_id uuid, kind text, media_path text, content text, bg text,
               created_at timestamptz, expires_at timestamptz, viewed boolean, my_reaction text, view_count bigint)
language sql stable security definer set search_path = '' as $$
  select m.id, m.author_id, m.kind, m.media_path, m.content, m.bg, m.created_at, m.expires_at,
         (v.viewer_id is not null or m.author_id = auth.uid()),
         r.emoji,
         case when m.author_id = auth.uid()
              then (select count(*) from public.moment_views mv where mv.moment_id = m.id) else 0 end
    from public.moments m
    left join public.moment_views v on v.moment_id = m.id and v.viewer_id = auth.uid()
    left join public.moment_reactions r on r.moment_id = m.id and r.user_id = auth.uid()
   where auth.uid() is not null
     and m.author_id = p_author
     and m.expires_at > now()
     and public.can_view_content(auth.uid(), m.author_id)
   order by m.created_at asc;
$$;

-- ---------- Marcar como visto ----------
create or replace function public.view_moment(p_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare v_author uuid;
begin
  if auth.uid() is null then raise exception 'zone_not_authenticated'; end if;
  select author_id into v_author from public.moments where id = p_id and expires_at > now();
  if v_author is null or v_author = auth.uid() or not public.can_view_content(auth.uid(), v_author) then return; end if;
  insert into public.moment_views (moment_id, viewer_id) values (p_id, auth.uid()) on conflict do nothing;
end $$;

-- ---------- Reaccionar (emoji nulo = quitar la reacción) ----------
create or replace function public.react_moment(p_id uuid, p_emoji text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_author uuid;
begin
  if auth.uid() is null then raise exception 'zone_not_authenticated'; end if;
  select author_id into v_author from public.moments where id = p_id and expires_at > now();
  if v_author is null or v_author = auth.uid() or not public.can_view_content(auth.uid(), v_author) then
    raise exception 'zone_forbidden';
  end if;
  if p_emoji is null then
    delete from public.moment_reactions where moment_id = p_id and user_id = auth.uid();
    return;
  end if;
  if p_emoji not in ('💚', '🔥', '😮', '😂') then raise exception 'zone_invalid_reaction'; end if;
  insert into public.moment_reactions (moment_id, user_id, emoji) values (p_id, auth.uid(), p_emoji)
  on conflict (moment_id, user_id) do update set emoji = excluded.emoji, created_at = now();
end $$;

-- ---------- Quién lo vio (solo el autor) ----------
create or replace function public.moment_viewers(p_id uuid)
returns table (user_id uuid, username text, display_name text, photo_url text, is_verified boolean,
               viewed_at timestamptz, emoji text)
language sql stable security definer set search_path = '' as $$
  select p.id, p.username, p.display_name, p.photo_url, p.is_verified, v.viewed_at, r.emoji
    from public.moments m
    join public.moment_views v on v.moment_id = m.id
    join public.profiles p on p.id = v.viewer_id
    left join public.moment_reactions r on r.moment_id = m.id and r.user_id = v.viewer_id
   where m.id = p_id and m.author_id = auth.uid()
   order by v.viewed_at desc
   limit 200;
$$;

do $$
declare f text;
begin
  foreach f in array array[
    'create_moment(text, text, text, text)', 'delete_moment(uuid)', 'moments_feed()', 'moments_discover()',
    'author_moments(uuid)', 'view_moment(uuid)', 'react_moment(uuid, text)', 'moment_viewers(uuid)'
  ] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;

-- ---------- Almacenamiento: bucket público, cada quien solo en su carpeta ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('moments', 'moments', true, 20971520,
     array['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/quicktime'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists zone_moments_insert on storage.objects;
create policy zone_moments_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'moments' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists zone_moments_select_own on storage.objects;
create policy zone_moments_select_own on storage.objects for select to authenticated
  using (bucket_id = 'moments' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists zone_moments_delete_own on storage.objects;
create policy zone_moments_delete_own on storage.objects for delete to authenticated
  using (bucket_id = 'moments' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- ---------- Limpieza automática de registros vencidos (cada hora) ----------
-- Si tu proyecto no permite activar pg_cron desde SQL, esto solo avisa: los Momentos vencidos
-- igual dejan de verse (las consultas filtran por fecha) y se borran al publicar uno nuevo.
do $$
begin
  create extension if not exists pg_cron with schema pg_catalog;
  perform cron.unschedule('zone_expire_moments') where exists (select 1 from cron.job where jobname = 'zone_expire_moments');
  perform cron.schedule('zone_expire_moments', '17 * * * *',
    $job$delete from public.moments where expires_at < now() - interval '1 hour'$job$);
exception when others then
  raise notice 'pg_cron no disponible (%): la limpieza se hará al publicar.', sqlerrm;
end $$;
