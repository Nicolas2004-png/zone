-- Estadísticas de publicación: cuántas personas distintas la vieron (y me gusta, comentarios, guardados).
-- Solo la ve el autor. Las vistas son anónimas para el autor: solo se guarda el conteo, nunca se le muestra quién.
create table if not exists public.post_views (
  post_id   uuid not null references public.posts (id) on delete cascade,
  viewer_id uuid not null references public.profiles (id) on delete cascade,
  first_seen timestamptz not null default now(),
  primary key (post_id, viewer_id)
);
create index if not exists post_views_viewer_idx on public.post_views (viewer_id);
alter table public.post_views enable row level security;
revoke all on public.post_views from anon, authenticated;

-- Registra que la persona vio estas publicaciones (máx. 30 a la vez; ignora las propias y las que no puede ver).
create or replace function public.record_post_views(p_ids uuid[])
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or p_ids is null then return; end if;
  insert into public.post_views (post_id, viewer_id)
  select p.id, auth.uid()
    from public.posts p
   where p.id = any (p_ids[1:30])
     and p.user_id <> auth.uid()
     and public.can_view_post(auth.uid(), p.user_id, p.visibility)
  on conflict do nothing;
end $$;

-- Cifras de una publicación propia.
create or replace function public.post_stats(p_post uuid)
returns table (views bigint, likes bigint, comments bigint, saves bigint, created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select (select count(*) from public.post_views v where v.post_id = p.id),
         p.likes_count::bigint,
         p.comments_count::bigint,
         (select count(*) from public.saved_posts s where s.post_id = p.id),
         p.created_at
    from public.posts p
   where p.id = p_post and p.user_id = auth.uid();
$$;

revoke all on function public.record_post_views(uuid[]) from public, anon;
revoke all on function public.post_stats(uuid) from public, anon;
grant execute on function public.record_post_views(uuid[]) to authenticated;
grant execute on function public.post_stats(uuid) to authenticated;
