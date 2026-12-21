-- =====================================================================
-- ZONE · Migración 019 · Retos de la Zona
-- Pégala en Supabase → SQL Editor → Run (después de la 018). Se puede ejecutar varias veces.
--
-- * Un reto es un tema con fecha de cierre (ej. "Dibujo de la semana"). Solo hay uno activo a la vez.
-- * Lo crean y terminan los administradores (desde Moderación → Retos en la app).
-- * Participar = compartir una obra de la Zona con challenge_id. El servidor comprueba que el reto
--   esté activo y que la categoría coincida (si el reto fija una).
-- * Todas las personas pueden ver los retos; nadie los escribe directamente.
-- =====================================================================

create table if not exists public.challenges (
  id          uuid primary key default gen_random_uuid(),
  title       text not null check (char_length(btrim(title)) between 3 and 60),
  description text not null default '' check (char_length(description) <= 300),
  category    text check (category is null or category in ('drawing', 'photography', 'writing', 'crafts', 'ideas', 'other')),
  starts_at   timestamptz not null default now(),
  ends_at     timestamptz not null,
  created_by  uuid references public.profiles (id) on delete set null,
  created_at  timestamptz not null default now()
);
-- El cierre puede ser igual al inicio (un reto terminado al instante nunca estuvo activo).
alter table public.challenges drop constraint if exists challenges_check;
alter table public.challenges drop constraint if exists challenges_dates_check;
alter table public.challenges add constraint challenges_dates_check check (ends_at >= starts_at);

create index if not exists challenges_active_idx on public.challenges (ends_at desc);

alter table public.challenges enable row level security;
revoke all on public.challenges from anon, authenticated;
grant select on public.challenges to authenticated;
drop policy if exists challenges_select on public.challenges;
create policy challenges_select on public.challenges for select to authenticated using (true);

-- ---------- Participaciones: posts.challenge_id ----------
alter table public.posts add column if not exists challenge_id uuid references public.challenges (id) on delete set null;
create index if not exists posts_challenge_idx on public.posts (challenge_id, likes_count desc) where challenge_id is not null;
grant insert (challenge_id) on public.posts to authenticated;

create or replace function public.check_post_challenge() returns trigger
language plpgsql security definer set search_path = '' as $$
declare c public.challenges;
begin
  if new.challenge_id is null then return new; end if;
  if new.comfort_category is null then raise exception 'zone_challenge_needs_zone'; end if;
  select * into c from public.challenges where id = new.challenge_id;
  if not found or now() < c.starts_at or now() >= c.ends_at then raise exception 'zone_challenge_closed'; end if;
  if c.category is not null and c.category <> new.comfort_category then raise exception 'zone_challenge_category'; end if;
  return new;
end $$;
revoke all on function public.check_post_challenge() from public, anon, authenticated;
drop trigger if exists posts_challenge_check on public.posts;
create trigger posts_challenge_check before insert on public.posts
  for each row execute function public.check_post_challenge();

-- ---------- El reto activo (con cuántas obras y si ya participé) ----------
create or replace function public.active_challenge()
returns table (id uuid, title text, description text, category text, starts_at timestamptz, ends_at timestamptz,
               entries bigint, joined boolean)
language sql stable security definer set search_path = '' as $$
  select c.id, c.title, c.description, c.category, c.starts_at, c.ends_at,
         (select count(*) from public.posts p where p.challenge_id = c.id),
         exists (select 1 from public.posts p where p.challenge_id = c.id and p.user_id = auth.uid())
    from public.challenges c
   where auth.uid() is not null and now() >= c.starts_at and now() < c.ends_at
   order by c.starts_at desc
   limit 1;
$$;

-- ---------- Administración ----------
create or replace function public.admin_create_challenge(
  p_title text, p_description text, p_category text, p_days integer, p_notify boolean default true
) returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  if not public.am_i_admin() then raise exception 'zone_forbidden'; end if;
  if p_days is null or p_days not between 1 and 30 then raise exception 'zone_invalid_days'; end if;
  if exists (select 1 from public.challenges where now() >= starts_at and now() < ends_at) then
    raise exception 'zone_challenge_exists';
  end if;
  insert into public.challenges (title, description, category, ends_at, created_by)
  values (btrim(p_title), btrim(coalesce(p_description, '')), nullif(p_category, ''), now() + make_interval(days => p_days), auth.uid())
  returning id into v_id;
  if p_notify then
    perform public.broadcast_push('Nuevo reto en la Zona', left(btrim(p_title), 100), '/comfort');
  end if;
  return v_id;
end $$;

create or replace function public.admin_end_challenge(p_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.am_i_admin() then raise exception 'zone_forbidden'; end if;
  update public.challenges set ends_at = now() where id = p_id and ends_at > now();
end $$;

create or replace function public.admin_challenges()
returns table (id uuid, title text, category text, starts_at timestamptz, ends_at timestamptz, entries bigint)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.am_i_admin() then raise exception 'zone_forbidden'; end if;
  return query
  select c.id, c.title, c.category, c.starts_at, c.ends_at,
         (select count(*) from public.posts p where p.challenge_id = c.id)
    from public.challenges c order by c.starts_at desc limit 20;
end $$;

do $$
declare f text;
begin
  foreach f in array array[
    'active_challenge()', 'admin_create_challenge(text, text, text, integer, boolean)',
    'admin_end_challenge(uuid)', 'admin_challenges()'
  ] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
