-- ZONE · 021 · Opciones al crear una publicación: ubicación (texto) y permitir comentarios.
alter table public.posts add column if not exists location text check (location is null or char_length(location) <= 80);
alter table public.posts add column if not exists allow_comments boolean not null default true;

grant insert (id, user_id, description, media_type, media_path, thumbnail_path, visibility, location, allow_comments)
  on public.posts to authenticated;
grant update (description, visibility, allow_comments) on public.posts to authenticated;

-- Solo se puede comentar si la publicación lo permite.
drop policy if exists comments_insert_own on public.comments;
create policy comments_insert_own on public.comments
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.posts p where p.id = post_id and p.allow_comments)
  );
