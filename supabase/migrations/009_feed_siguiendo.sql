-- =====================================================================
-- ZONE · Migración 009 · "Siguiendo" muestra solo a quienes sigues
-- Pégala en Supabase → SQL Editor → Run (después de la 008).
-- Antes, la pestaña "Siguiendo" incluía también tus propias publicaciones.
-- Tus publicaciones siguen apareciendo en "Para ti" y en tu perfil.
-- Se puede ejecutar varias veces sin romper nada.
-- =====================================================================
create or replace function public.feed_following(p_before timestamptz default null, p_limit integer default 15)
returns setof public.posts
language sql stable security invoker set search_path = ''
as $$
  select p.*
  from public.posts p
  where p.user_id in (select f.following_id from public.follows f where f.follower_id = (select auth.uid()))
    and (p_before is null or p.created_at < p_before)
  order by p.created_at desc
  limit least(greatest(p_limit, 1), 50);
$$;
