-- ZONE · 024 · Encuestas: una publicación con una pregunta y de 2 a 4 opciones. Un voto por persona, no se cambia.
alter table public.posts add column if not exists is_poll boolean not null default false;
alter table public.posts add column if not exists poll_ends_at timestamptz;

create table if not exists public.poll_options (
  id        uuid primary key default gen_random_uuid(),
  post_id   uuid not null references public.posts(id) on delete cascade,
  position  smallint not null check (position between 0 and 3),
  label     text not null check (char_length(btrim(label)) between 1 and 40),
  unique (post_id, position)
);

create table if not exists public.poll_votes (
  post_id    uuid not null references public.posts(id) on delete cascade,
  user_id    uuid not null references auth.users(id) on delete cascade,
  option_id  uuid not null references public.poll_options(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);
create index if not exists poll_votes_option_idx on public.poll_votes (option_id);

-- Todo pasa por las funciones de abajo: nadie lee ni escribe estas tablas directamente.
alter table public.poll_options enable row level security;
alter table public.poll_votes   enable row level security;
revoke all on public.poll_options, public.poll_votes from anon, authenticated;

-- Crear una encuesta (publicación + opciones en un solo paso).
create or replace function public.create_poll_post(
  p_question text, p_options text[], p_days integer,
  p_visibility text default 'public', p_allow_comments boolean default true, p_location text default null
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  q text := btrim(coalesce(p_question, ''));
  opts text[];
  o text;
  pid uuid;
  i integer := 0;
begin
  if uid is null then raise exception 'zone_not_authenticated'; end if;
  if char_length(q) < 1 or char_length(q) > 300 then raise exception 'zone_poll_question'; end if;
  if p_days not in (1, 3, 7) then raise exception 'zone_poll_days'; end if;
  if p_visibility not in ('public', 'followers') then raise exception 'zone_poll_visibility'; end if;

  select coalesce(array_agg(btrim(x)), '{}') into opts from unnest(coalesce(p_options, '{}')) as x where btrim(x) <> '';
  if coalesce(array_length(opts, 1), 0) < 2 or array_length(opts, 1) > 4 then raise exception 'zone_poll_options'; end if;
  if (select count(distinct lower(x)) from unnest(opts) as x) <> array_length(opts, 1) then raise exception 'zone_poll_duplicates'; end if;
  foreach o in array opts loop
    if char_length(o) > 40 then raise exception 'zone_poll_option_long'; end if;
  end loop;

  insert into public.posts (user_id, description, media_type, visibility, allow_comments, location, is_poll, poll_ends_at)
    values (uid, q, 'text', p_visibility, coalesce(p_allow_comments, true),
            nullif(left(btrim(coalesce(p_location, '')), 80), ''), true, now() + make_interval(days => p_days))
    returning id into pid;

  foreach o in array opts loop
    insert into public.poll_options (post_id, position, label) values (pid, i, o);
    i := i + 1;
  end loop;
  return pid;
end $$;

-- Votar (una sola vez, mientras la encuesta siga abierta y la persona pueda ver la publicación).
create or replace function public.vote_poll(p_post uuid, p_option uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  p public.posts%rowtype;
begin
  if uid is null then raise exception 'zone_not_authenticated'; end if;
  select * into p from public.posts where id = p_post;
  if not found or not p.is_poll then raise exception 'zone_not_poll'; end if;
  if not public.can_view_post(uid, p.user_id, p.visibility) then raise exception 'zone_forbidden'; end if;
  if p.poll_ends_at <= now() then raise exception 'zone_poll_closed'; end if;
  if not exists (select 1 from public.poll_options where id = p_option and post_id = p_post) then raise exception 'zone_bad_option'; end if;
  begin
    insert into public.poll_votes (post_id, user_id, option_id) values (p_post, uid, p_option);
  exception when unique_violation then
    raise exception 'zone_already_voted';
  end;
end $$;

-- Opciones y resultados. Los votos solo se muestran a quien ya votó, al autor o cuando la encuesta terminó.
create or replace function public.polls_for_posts(p_ids uuid[])
returns table (post_id uuid, option_id uuid, option_position smallint, label text, votes bigint, my_option uuid, ends_at timestamptz, total bigint)
language sql stable security definer set search_path = '' as $$
  select o.post_id, o.id, o.position, o.label,
         case when mine.option_id is not null or p.poll_ends_at <= now() or p.user_id = auth.uid()
              then (select count(*) from public.poll_votes v where v.option_id = o.id) end,
         mine.option_id,
         p.poll_ends_at,
         case when mine.option_id is not null or p.poll_ends_at <= now() or p.user_id = auth.uid()
              then (select count(*) from public.poll_votes v where v.post_id = o.post_id) end
  from public.poll_options o
  join public.posts p on p.id = o.post_id
  left join public.poll_votes mine on mine.post_id = o.post_id and mine.user_id = auth.uid()
  where o.post_id = any (coalesce(p_ids, '{}'))
    and public.can_view_post(auth.uid(), p.user_id, p.visibility)
  order by o.post_id, o.position;
$$;

revoke all on function public.create_poll_post(text, text[], integer, text, boolean, text),
  public.vote_poll(uuid, uuid), public.polls_for_posts(uuid[]) from public, anon;
grant execute on function public.create_poll_post(text, text[], integer, text, boolean, text),
  public.vote_poll(uuid, uuid), public.polls_for_posts(uuid[]) to authenticated;
