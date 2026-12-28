-- ZONE · 022 · Hashtags: se detectan en el texto de las publicaciones (#tema) y permiten
-- ver las tendencias de la semana y las publicaciones de cada tema.
create table if not exists public.post_hashtags (
  post_id    uuid not null references public.posts(id) on delete cascade,
  tag        text not null check (tag ~ '^[[:alnum:]_]{2,30}$'),
  created_at timestamptz not null default now(),
  primary key (post_id, tag)
);
create index if not exists post_hashtags_tag_idx on public.post_hashtags (tag, created_at desc);
create index if not exists post_hashtags_recent_idx on public.post_hashtags (created_at desc);

alter table public.post_hashtags enable row level security;
revoke all on public.post_hashtags from anon, authenticated;
grant select on public.post_hashtags to authenticated;

-- Solo se ve la etiqueta de publicaciones que la persona puede ver (respeta privacidad y bloqueos).
drop policy if exists post_hashtags_select on public.post_hashtags;
create policy post_hashtags_select on public.post_hashtags
  for select to authenticated
  using (exists (select 1 from public.posts p where p.id = post_id));

-- Mantiene las etiquetas al crear o editar el texto de una publicación (máximo 10 por publicación).
create or replace function public.sync_post_hashtags()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  delete from public.post_hashtags where post_id = new.id;
  insert into public.post_hashtags (post_id, tag, created_at)
  select new.id, t.tag, new.created_at
  from (
    select distinct lower(m[1]) as tag
    from regexp_matches(coalesce(new.description, ''), '(?:^|[^[:alnum:]_&])#([[:alnum:]_]{2,30})', 'g') as m
    limit 10
  ) t;
  return new;
end $$;

drop trigger if exists posts_sync_hashtags on public.posts;
create trigger posts_sync_hashtags
  after insert or update of description on public.posts
  for each row execute function public.sync_post_hashtags();

revoke all on function public.sync_post_hashtags() from public, anon, authenticated;

-- Publicaciones que ya existían
insert into public.post_hashtags (post_id, tag, created_at)
select p.id, t.tag, p.created_at
from public.posts p
cross join lateral (
  select distinct lower(m[1]) as tag
  from regexp_matches(coalesce(p.description, ''), '(?:^|[^[:alnum:]_&])#([[:alnum:]_]{2,30})', 'g') as m
  limit 10
) t
on conflict do nothing;

-- Etiquetas de moda: las más usadas en los últimos 7 días (solo cuentan publicaciones visibles para quien consulta).
create or replace function public.trending_hashtags(p_limit integer default 12)
returns table (tag text, posts_count bigint)
language sql stable security invoker set search_path = '' as $$
  select h.tag, count(*)::bigint
  from public.post_hashtags h
  where h.created_at > now() - interval '7 days'
  group by h.tag
  order by count(*) desc, max(h.created_at) desc
  limit least(greatest(p_limit, 1), 30);
$$;

-- Sugerencias al escribir #algo
create or replace function public.search_hashtags(p_q text, p_limit integer default 8)
returns table (tag text, posts_count bigint)
language sql stable security invoker set search_path = '' as $$
  select h.tag, count(*)::bigint
  from public.post_hashtags h
  where length(regexp_replace(coalesce(p_q, ''), '[^[:alnum:]_]', '', 'g')) >= 1
    and h.tag like lower(regexp_replace(p_q, '[^[:alnum:]_]', '', 'g')) || '%'
  group by h.tag
  order by count(*) desc
  limit least(greatest(p_limit, 1), 20);
$$;

-- Publicaciones de una etiqueta, de la más reciente a la más antigua.
create or replace function public.posts_by_hashtag(p_tag text, p_before timestamptz default null, p_limit integer default 20)
returns setof public.posts
language sql stable security invoker set search_path = '' as $$
  select p.*
  from public.posts p
  join public.post_hashtags h on h.post_id = p.id
  where h.tag = lower(p_tag)
    and (p_before is null or p.created_at < p_before)
  order by p.created_at desc
  limit least(greatest(p_limit, 1), 50);
$$;

revoke all on function public.trending_hashtags(integer), public.search_hashtags(text, integer),
  public.posts_by_hashtag(text, timestamptz, integer) from public, anon;
grant execute on function public.trending_hashtags(integer), public.search_hashtags(text, integer),
  public.posts_by_hashtag(text, timestamptz, integer) to authenticated;
