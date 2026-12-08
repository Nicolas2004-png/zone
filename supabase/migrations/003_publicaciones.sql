-- =====================================================================
-- ZONE · Migración 003 · Publicaciones, comentarios, likes, guardados
--                         y almacenamiento (fotos, videos, avatares)
-- Pégala completa en Supabase → SQL Editor → New query → Run.
-- Requiere la 001 y la 002. Es segura de repetir.
-- =====================================================================

-- ---------- Tablas ----------
create table if not exists public.posts (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references public.profiles (id) on delete cascade,
  description    text not null default '' check (char_length(description) <= 2200),
  media_type     text not null default 'text' check (media_type in ('text', 'image', 'video')),
  media_path     text check (char_length(media_path) <= 300),       -- ruta dentro del bucket "posts"
  thumbnail_path text check (char_length(thumbnail_path) <= 300),
  visibility     text not null default 'public' check (visibility in ('public', 'followers')),
  likes_count    integer not null default 0 check (likes_count >= 0),
  comments_count integer not null default 0 check (comments_count >= 0),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  -- Texto: sin archivo y con contenido. Foto/video: con archivo.
  check (
    (media_type = 'text' and media_path is null and char_length(btrim(description)) > 0)
    or (media_type <> 'text' and media_path is not null)
  ),
  -- Los archivos deben estar dentro de la carpeta del propio autor.
  check (media_path is null or media_path like user_id::text || '/%'),
  check (thumbnail_path is null or thumbnail_path like user_id::text || '/%')
);
create index if not exists posts_created_idx      on public.posts (created_at desc);
create index if not exists posts_user_created_idx on public.posts (user_id, created_at desc);
create index if not exists posts_user_type_idx    on public.posts (user_id, media_type, created_at desc);
create index if not exists posts_likes_idx        on public.posts (likes_count desc, created_at desc);

drop trigger if exists posts_touch on public.posts;
create trigger posts_touch before update on public.posts
  for each row execute function public.touch_updated_at();

create table if not exists public.post_likes (
  post_id    uuid not null references public.posts (id) on delete cascade,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)                      -- impide likes duplicados
);
create index if not exists post_likes_user_idx on public.post_likes (user_id, created_at desc);

create table if not exists public.comments (
  id          uuid primary key default gen_random_uuid(),
  post_id     uuid not null references public.posts (id) on delete cascade,
  user_id     uuid not null references public.profiles (id) on delete cascade,
  content     text not null check (char_length(btrim(content)) between 1 and 1000),
  likes_count integer not null default 0 check (likes_count >= 0),
  created_at  timestamptz not null default now()
);
create index if not exists comments_post_idx on public.comments (post_id, created_at);

create table if not exists public.comment_likes (
  comment_id uuid not null references public.comments (id) on delete cascade,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (comment_id, user_id)
);

create table if not exists public.saved_posts (
  user_id    uuid not null references public.profiles (id) on delete cascade,
  post_id    uuid not null references public.posts (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, post_id)
);
create index if not exists saved_posts_user_idx on public.saved_posts (user_id, created_at desc);

-- ---------- ¿Puede este usuario ver esta publicación? ----------
-- Dueño: siempre. Bloqueados: nunca. Cuenta privada: solo seguidores.
-- Visibilidad "followers": solo seguidores.
create or replace function public.can_view_post(p_viewer uuid, p_owner uuid, p_visibility text)
returns boolean language sql stable security definer set search_path = ''
as $$
  select public.can_view_content(p_viewer, p_owner)
     and (
       p_viewer = p_owner
       or p_visibility = 'public'
       or public.is_following(p_viewer, p_owner)
     );
$$;
revoke all on function public.can_view_post(uuid, uuid, text) from public, anon;
grant execute on function public.can_view_post(uuid, uuid, text) to authenticated;

-- ---------- Contadores automáticos ----------
create or replace function public.count_posts()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    update public.profiles set posts_count = posts_count + 1 where id = new.user_id;
  else
    update public.profiles set posts_count = greatest(posts_count - 1, 0) where id = old.user_id;
  end if;
  return null;
end;
$$;
drop trigger if exists posts_counter on public.posts;
create trigger posts_counter after insert or delete on public.posts
  for each row execute function public.count_posts();

create or replace function public.count_post_likes()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    update public.posts set likes_count = likes_count + 1 where id = new.post_id;
  else
    update public.posts set likes_count = greatest(likes_count - 1, 0) where id = old.post_id;
  end if;
  return null;
end;
$$;
drop trigger if exists post_likes_counter on public.post_likes;
create trigger post_likes_counter after insert or delete on public.post_likes
  for each row execute function public.count_post_likes();

create or replace function public.count_comments()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    update public.posts set comments_count = comments_count + 1 where id = new.post_id;
  else
    update public.posts set comments_count = greatest(comments_count - 1, 0) where id = old.post_id;
  end if;
  return null;
end;
$$;
drop trigger if exists comments_counter on public.comments;
create trigger comments_counter after insert or delete on public.comments
  for each row execute function public.count_comments();

create or replace function public.count_comment_likes()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    update public.comments set likes_count = likes_count + 1 where id = new.comment_id;
  else
    update public.comments set likes_count = greatest(likes_count - 1, 0) where id = old.comment_id;
  end if;
  return null;
end;
$$;
drop trigger if exists comment_likes_counter on public.comment_likes;
create trigger comment_likes_counter after insert or delete on public.comment_likes
  for each row execute function public.count_comment_likes();

revoke all on function public.count_posts()         from public, anon, authenticated;
revoke all on function public.count_post_likes()    from public, anon, authenticated;
revoke all on function public.count_comments()      from public, anon, authenticated;
revoke all on function public.count_comment_likes() from public, anon, authenticated;

-- ---------- Feeds (respetan la seguridad: security invoker) ----------
-- "Siguiendo": publicaciones mías y de quienes sigo.
create or replace function public.feed_following(p_before timestamptz default null, p_limit integer default 15)
returns setof public.posts
language sql stable security invoker set search_path = ''
as $$
  select p.*
  from public.posts p
  where (
      p.user_id = (select auth.uid())
      or p.user_id in (select f.following_id from public.follows f where f.follower_id = (select auth.uid()))
    )
    and (p_before is null or p.created_at < p_before)
  order by p.created_at desc
  limit least(greatest(p_limit, 1), 50);
$$;

-- "Tendencias": lo más gustado de los últimos 7 días.
create or replace function public.feed_trending(p_offset integer default 0, p_limit integer default 15)
returns setof public.posts
language sql stable security invoker set search_path = ''
as $$
  select p.*
  from public.posts p
  where p.created_at > now() - interval '7 days'
  order by p.likes_count desc, p.created_at desc
  offset greatest(p_offset, 0)
  limit least(greatest(p_limit, 1), 50);
$$;

revoke all on function public.feed_following(timestamptz, integer) from public, anon;
revoke all on function public.feed_trending(integer, integer)      from public, anon;
grant execute on function public.feed_following(timestamptz, integer) to authenticated;
grant execute on function public.feed_trending(integer, integer)      to authenticated;

-- =====================================================================
-- SEGURIDAD de las tablas
-- =====================================================================
alter table public.posts         enable row level security;
alter table public.post_likes    enable row level security;
alter table public.comments      enable row level security;
alter table public.comment_likes enable row level security;
alter table public.saved_posts   enable row level security;

revoke all on public.posts, public.post_likes, public.comments, public.comment_likes, public.saved_posts
  from anon, authenticated;

-- ----- posts -----
grant select on public.posts to authenticated;
grant insert (id, user_id, description, media_type, media_path, thumbnail_path, visibility)
  on public.posts to authenticated;
grant update (description, visibility) on public.posts to authenticated;
grant delete on public.posts to authenticated;

drop policy if exists posts_select on public.posts;
create policy posts_select on public.posts
  for select to authenticated
  using (public.can_view_post((select auth.uid()), user_id, visibility));

drop policy if exists posts_insert_own on public.posts;
create policy posts_insert_own on public.posts
  for insert to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists posts_update_own on public.posts;
create policy posts_update_own on public.posts
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists posts_delete_own on public.posts;
create policy posts_delete_own on public.posts
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- ----- post_likes (solo se puede dar like a publicaciones que puedes ver) -----
grant select on public.post_likes to authenticated;
grant insert (post_id, user_id) on public.post_likes to authenticated;
grant delete on public.post_likes to authenticated;

drop policy if exists post_likes_select on public.post_likes;
create policy post_likes_select on public.post_likes
  for select to authenticated
  using (exists (select 1 from public.posts p where p.id = post_id));

drop policy if exists post_likes_insert_own on public.post_likes;
create policy post_likes_insert_own on public.post_likes
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.posts p where p.id = post_id)
  );

drop policy if exists post_likes_delete_own on public.post_likes;
create policy post_likes_delete_own on public.post_likes
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- ----- comments -----
grant select on public.comments to authenticated;
grant insert (post_id, user_id, content) on public.comments to authenticated;
grant delete on public.comments to authenticated;

drop policy if exists comments_select on public.comments;
create policy comments_select on public.comments
  for select to authenticated
  using (
    exists (select 1 from public.posts p where p.id = post_id)
    and not public.is_blocked_between(user_id, (select auth.uid()))
  );

drop policy if exists comments_insert_own on public.comments;
create policy comments_insert_own on public.comments
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.posts p where p.id = post_id)
  );

-- Borra el autor del comentario o el dueño de la publicación.
drop policy if exists comments_delete on public.comments;
create policy comments_delete on public.comments
  for delete to authenticated
  using (
    user_id = (select auth.uid())
    or exists (select 1 from public.posts p where p.id = post_id and p.user_id = (select auth.uid()))
  );

-- ----- comment_likes -----
grant select on public.comment_likes to authenticated;
grant insert (comment_id, user_id) on public.comment_likes to authenticated;
grant delete on public.comment_likes to authenticated;

drop policy if exists comment_likes_select on public.comment_likes;
create policy comment_likes_select on public.comment_likes
  for select to authenticated
  using (exists (select 1 from public.comments c where c.id = comment_id));

drop policy if exists comment_likes_insert_own on public.comment_likes;
create policy comment_likes_insert_own on public.comment_likes
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.comments c where c.id = comment_id)
  );

drop policy if exists comment_likes_delete_own on public.comment_likes;
create policy comment_likes_delete_own on public.comment_likes
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- ----- saved_posts (privado: solo el dueño) -----
grant select on public.saved_posts to authenticated;
grant insert (user_id, post_id) on public.saved_posts to authenticated;
grant delete on public.saved_posts to authenticated;

drop policy if exists saved_posts_select_own on public.saved_posts;
create policy saved_posts_select_own on public.saved_posts
  for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists saved_posts_insert_own on public.saved_posts;
create policy saved_posts_insert_own on public.saved_posts
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.posts p where p.id = post_id)
  );

drop policy if exists saved_posts_delete_own on public.saved_posts;
create policy saved_posts_delete_own on public.saved_posts
  for delete to authenticated using (user_id = (select auth.uid()));

-- =====================================================================
-- ALMACENAMIENTO (Supabase Storage)
--   avatars/{uid}/...            fotos de perfil (público, hasta 5 MB)
--   posts/{uid}/{postId}/...     fotos y videos (público, hasta 50 MB)
-- Solo puedes subir, cambiar o borrar archivos dentro de TU carpeta {uid}.
-- Los nombres de archivo serán aleatorios, así que las direcciones no se pueden adivinar.
-- =====================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('avatars', 'avatars', true, 5242880,
     array['image/jpeg', 'image/png', 'image/webp']),
  ('posts', 'posts', true, 52428800,
     array['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/quicktime'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists zone_media_insert on storage.objects;
create policy zone_media_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id in ('avatars', 'posts')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists zone_media_select_own on storage.objects;
create policy zone_media_select_own on storage.objects
  for select to authenticated
  using (
    bucket_id in ('avatars', 'posts')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists zone_media_update_own on storage.objects;
create policy zone_media_update_own on storage.objects
  for update to authenticated
  using (
    bucket_id in ('avatars', 'posts')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id in ('avatars', 'posts')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists zone_media_delete_own on storage.objects;
create policy zone_media_delete_own on storage.objects
  for delete to authenticated
  using (
    bucket_id in ('avatars', 'posts')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
