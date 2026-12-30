-- Momentos: en "descubrir" (personas que aún no sigues) ahora también se recuerda qué ya viste.
drop function if exists public.moments_discover();
create or replace function public.moments_discover()
returns table (author_id uuid, username text, display_name text, photo_url text, is_verified boolean,
               moment_count bigint, unseen_count bigint, latest_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select p.id, p.username, p.display_name, p.photo_url, p.is_verified,
         count(*),
         count(*) filter (where v.viewer_id is null),
         max(m.created_at)
    from public.moments m
    join public.profiles p on p.id = m.author_id
    left join public.moment_views v on v.moment_id = m.id and v.viewer_id = auth.uid()
   where auth.uid() is not null
     and m.expires_at > now()
     and not p.is_private
     and m.author_id <> auth.uid()
     and not exists (select 1 from public.follows f where f.follower_id = auth.uid() and f.following_id = m.author_id)
     and public.can_view_content(auth.uid(), m.author_id)
   group by p.id
   order by (count(*) filter (where v.viewer_id is null) > 0) desc, max(m.created_at) desc
   limit 20;
$$;
revoke all on function public.moments_discover() from public, anon;
grant execute on function public.moments_discover() to authenticated;
