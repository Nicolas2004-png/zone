-- Insignias por retos: la base de datos solo entrega las cifras (retos en los que participó y las
-- veces que gustó su mejor obra de un reto); la app decide qué insignias corresponden.
-- Solo cuentan las obras que quien consulta puede ver.
create or replace function public.challenge_stats(p_user uuid)
returns table (joined bigint, best_likes bigint)
language sql stable security definer set search_path = '' as $$
  select count(distinct p.challenge_id), coalesce(max(p.likes_count), 0)::bigint
    from public.posts p
   where auth.uid() is not null
     and p.user_id = p_user
     and p.challenge_id is not null
     and public.can_view_post(auth.uid(), p.user_id, p.visibility);
$$;
revoke all on function public.challenge_stats(uuid) from public, anon;
grant execute on function public.challenge_stats(uuid) to authenticated;
