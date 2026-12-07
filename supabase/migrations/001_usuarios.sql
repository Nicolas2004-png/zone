-- =====================================================================
-- ZONE · Migración 001 · Usuarios, datos privados y preferencias
-- Pégala completa en Supabase → SQL Editor → New query → Run.
-- Es segura de ejecutar más de una vez.
--
-- Nota: tu proyecto se creó SIN "Grant API access to new tables
-- automatically", por eso aquí damos permisos explícitos y mínimos.
-- =====================================================================

-- ---------- Función auxiliar: fecha de última modificación ----------
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------- Tabla: profiles (datos públicos del perfil) ----------
create table if not exists public.profiles (
  id              uuid primary key references auth.users (id) on delete cascade,
  username        text not null unique
                  check (username ~ '^[a-z0-9._]{3,30}$'),
  display_name    text not null default ''
                  check (char_length(display_name) <= 50),
  photo_url       text,
  biography       text not null default ''
                  check (char_length(biography) <= 150),
  is_verified     boolean not null default false,
  is_private      boolean not null default false,
  is_online       boolean not null default false,
  last_seen       timestamptz,
  followers_count integer not null default 0 check (followers_count >= 0),
  following_count integer not null default 0 check (following_count >= 0),
  posts_count     integer not null default 0 check (posts_count >= 0),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

drop trigger if exists profiles_touch on public.profiles;
create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();

-- ---------- Tabla: profile_private (solo el dueño la ve) ----------
create table if not exists public.profile_private (
  id         uuid primary key references public.profiles (id) on delete cascade,
  email      text,
  birth_date date
);

-- ---------- Tabla: user_settings (preferencias) ----------
create table if not exists public.user_settings (
  user_id                  uuid primary key references public.profiles (id) on delete cascade,
  show_online_status       boolean not null default true,
  read_receipts            boolean not null default true,
  allow_messages_from      text not null default 'everyone'
                           check (allow_messages_from in ('everyone', 'followers', 'none')),
  allow_mentions_from      text not null default 'everyone'
                           check (allow_mentions_from in ('everyone', 'followers', 'none')),
  notify_paused            boolean not null default false,
  notify_likes             boolean not null default true,
  notify_comments          boolean not null default true,
  notify_follows           boolean not null default true,
  notify_follow_requests   boolean not null default true,
  notify_messages          boolean not null default true,
  notify_mentions          boolean not null default true,
  sensitive_content_filter boolean not null default true,
  autoplay_videos          text not null default 'wifi'
                           check (autoplay_videos in ('always', 'wifi', 'never')),
  interests                text[] not null default '{}'
                           check (cardinality(interests) <= 12),
  language                 text not null default 'es'
                           check (language in ('es', 'en', 'pt')),
  text_size                text not null default 'normal'
                           check (text_size in ('small', 'normal', 'large')),
  reduce_motion            boolean not null default false,
  updated_at               timestamptz not null default now()
);

drop trigger if exists user_settings_touch on public.user_settings;
create trigger user_settings_touch before update on public.user_settings
  for each row execute function public.touch_updated_at();

-- ---------- Crear el perfil de un usuario (uso interno) ----------
-- Toma el usuario y el nombre de los datos del registro. Si el nombre de
-- usuario es inválido o ya existe, genera uno libre (el registro nunca falla).
create or replace function public.ensure_profile(p_id uuid, p_email text, p_meta jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  base      text;
  candidate text;
begin
  if exists (select 1 from public.profiles where id = p_id) then
    return;
  end if;

  base := regexp_replace(lower(coalesce(p_meta->>'username', '')), '[^a-z0-9._]', '', 'g');
  if char_length(base) < 3 then
    base := regexp_replace(lower(split_part(coalesce(p_email, ''), '@', 1)), '[^a-z0-9._]', '', 'g');
  end if;
  if char_length(base) < 3 then
    base := 'user' || substr(replace(p_id::text, '-', ''), 1, 6);
  end if;
  base := left(base, 24);

  candidate := base;
  while exists (select 1 from public.profiles where username = candidate) loop
    candidate := base || floor(random() * 10000)::int::text;
  end loop;

  insert into public.profiles (id, username, display_name)
  values (
    p_id,
    candidate,
    left(coalesce(nullif(btrim(p_meta->>'display_name'), ''), candidate), 50)
  );
  insert into public.profile_private (id, email) values (p_id, p_email);
  insert into public.user_settings (user_id) values (p_id);
end;
$$;

-- Trigger: cada cuenta nueva de Supabase Auth crea su perfil automáticamente.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.ensure_profile(new.id, new.email, coalesce(new.raw_user_meta_data, '{}'::jsonb));
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Estas funciones internas no las puede llamar nadie desde la app.
revoke all on function public.ensure_profile(uuid, text, jsonb) from public, anon, authenticated;
revoke all on function public.handle_new_user() from public, anon, authenticated;

-- ---------- ¿Está libre este nombre de usuario? (para el registro) ----------
create or replace function public.is_username_available(p_username text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select not exists (
    select 1 from public.profiles where username = lower(btrim(p_username))
  );
$$;

revoke all on function public.is_username_available(text) from public;
grant execute on function public.is_username_available(text) to anon, authenticated;

-- ---------- Crear perfiles de cuentas que ya existían ----------
select public.ensure_profile(u.id, u.email, coalesce(u.raw_user_meta_data, '{}'::jsonb))
from auth.users u
where not exists (select 1 from public.profiles p where p.id = u.id);

-- =====================================================================
-- SEGURIDAD: Row Level Security + permisos mínimos
-- =====================================================================
alter table public.profiles       enable row level security;
alter table public.profile_private enable row level security;
alter table public.user_settings  enable row level security;

revoke all on public.profiles        from anon, authenticated;
revoke all on public.profile_private from anon, authenticated;
revoke all on public.user_settings   from anon, authenticated;

-- profiles: cualquier usuario con sesión puede ver perfiles; solo edita el suyo,
-- y solo estas columnas (contadores e insignia de verificado quedan protegidos).
grant select on public.profiles to authenticated;
grant update (username, display_name, photo_url, biography, is_private, is_online, last_seen)
  on public.profiles to authenticated;

drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles
  for select to authenticated using (true);

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- profile_private: solo el dueño la lee; solo puede cambiar su fecha de nacimiento.
grant select on public.profile_private to authenticated;
grant update (birth_date) on public.profile_private to authenticated;

drop policy if exists profile_private_select_own on public.profile_private;
create policy profile_private_select_own on public.profile_private
  for select to authenticated using (id = (select auth.uid()));

drop policy if exists profile_private_update_own on public.profile_private;
create policy profile_private_update_own on public.profile_private
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- user_settings: solo el dueño la lee y la modifica.
grant select on public.user_settings to authenticated;
grant update (
  show_online_status, read_receipts, allow_messages_from, allow_mentions_from,
  notify_paused, notify_likes, notify_comments, notify_follows,
  notify_follow_requests, notify_messages, notify_mentions,
  sensitive_content_filter, autoplay_videos, interests,
  language, text_size, reduce_motion
) on public.user_settings to authenticated;

drop policy if exists user_settings_select_own on public.user_settings;
create policy user_settings_select_own on public.user_settings
  for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists user_settings_update_own on public.user_settings;
create policy user_settings_update_own on public.user_settings
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
