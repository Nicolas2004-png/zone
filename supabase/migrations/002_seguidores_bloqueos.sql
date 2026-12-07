-- =====================================================================
-- ZONE · Migración 002 · Seguidores, solicitudes y bloqueos
-- Pégala completa en Supabase → SQL Editor → New query → Run.
-- Requiere haber ejecutado antes la 001. Es segura de repetir.
--
-- Idea de seguridad: la app NO escribe en estas tablas directamente.
-- Solo puede LEER lo que le corresponde y pedir acciones mediante funciones
-- (follow_user, unfollow_user, respond_follow_request, block_user...) que
-- validan todo en el servidor. Así nadie puede hacer trampa.
-- =====================================================================

-- ---------- Tablas ----------
create table if not exists public.follows (
  follower_id  uuid not null references public.profiles (id) on delete cascade,
  following_id uuid not null references public.profiles (id) on delete cascade,
  created_at   timestamptz not null default now(),
  primary key (follower_id, following_id),          -- impide seguir dos veces
  check (follower_id <> following_id)               -- nadie se sigue a sí mismo
);
create index if not exists follows_following_idx on public.follows (following_id, created_at desc);
create index if not exists follows_follower_idx  on public.follows (follower_id, created_at desc);

-- Solo guarda solicitudes PENDIENTES. Al aceptar o rechazar, la fila se borra.
create table if not exists public.follow_requests (
  from_id    uuid not null references public.profiles (id) on delete cascade,
  to_id      uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (from_id, to_id),
  check (from_id <> to_id)
);
create index if not exists follow_requests_to_idx on public.follow_requests (to_id, created_at desc);

create table if not exists public.blocks (
  blocker_id uuid not null references public.profiles (id) on delete cascade,
  blocked_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);
create index if not exists blocks_blocked_idx on public.blocks (blocked_id);

-- ---------- Funciones de ayuda (las usarán también las reglas de publicaciones y chats) ----------
create or replace function public.is_blocked_between(a uuid, b uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.blocks
    where (blocker_id = a and blocked_id = b) or (blocker_id = b and blocked_id = a)
  );
$$;

create or replace function public.has_blocked(p_blocker uuid, p_blocked uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.blocks where blocker_id = p_blocker and blocked_id = p_blocked);
$$;

create or replace function public.is_following(p_follower uuid, p_target uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.follows where follower_id = p_follower and following_id = p_target);
$$;

-- ¿Puede p_viewer ver el contenido (publicaciones, listas) de p_owner?
-- Sí: si es él mismo, o si no hay bloqueo y la cuenta es pública o la sigue.
create or replace function public.can_view_content(p_viewer uuid, p_owner uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select coalesce(p_viewer = p_owner, false)
      or (
        p_viewer is not null
        and not exists (
          select 1 from public.blocks b
          where (b.blocker_id = p_viewer and b.blocked_id = p_owner)
             or (b.blocker_id = p_owner and b.blocked_id = p_viewer)
        )
        and (
          exists (select 1 from public.profiles pr where pr.id = p_owner and not pr.is_private)
          or exists (select 1 from public.follows f where f.follower_id = p_viewer and f.following_id = p_owner)
        )
      );
$$;

-- ---------- Contadores automáticos (la app no puede tocarlos) ----------
create or replace function public.follows_counters()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    update public.profiles set followers_count = followers_count + 1 where id = new.following_id;
    update public.profiles set following_count = following_count + 1 where id = new.follower_id;
  elsif tg_op = 'DELETE' then
    update public.profiles set followers_count = greatest(followers_count - 1, 0) where id = old.following_id;
    update public.profiles set following_count = greatest(following_count - 1, 0) where id = old.follower_id;
  end if;
  return null;
end;
$$;

drop trigger if exists follows_counters_trg on public.follows;
create trigger follows_counters_trg
  after insert or delete on public.follows
  for each row execute function public.follows_counters();

-- Si una cuenta privada pasa a pública, sus solicitudes pendientes se aceptan solas.
create or replace function public.accept_pending_on_public()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.follows (follower_id, following_id)
  select r.from_id, new.id
  from public.follow_requests r
  where r.to_id = new.id
    and not public.is_blocked_between(r.from_id, new.id)
  on conflict do nothing;
  delete from public.follow_requests where to_id = new.id;
  return null;
end;
$$;

drop trigger if exists profiles_publicized on public.profiles;
create trigger profiles_publicized
  after update of is_private on public.profiles
  for each row when (old.is_private and not new.is_private)
  execute function public.accept_pending_on_public();

-- ---------- Acciones (funciones que llama la app) ----------
-- Seguir: cuenta pública → 'following'; cuenta privada → 'requested' (solicitud).
create or replace function public.follow_user(p_target uuid)
returns text language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_private boolean;
begin
  if v_uid is null then raise exception 'zone_auth'; end if;
  if v_uid = p_target then raise exception 'zone_self'; end if;

  select is_private into v_private from public.profiles where id = p_target;
  if not found then raise exception 'zone_not_found'; end if;
  if public.is_blocked_between(v_uid, p_target) then raise exception 'zone_blocked'; end if;

  if exists (select 1 from public.follows where follower_id = v_uid and following_id = p_target) then
    return 'following';
  end if;

  if v_private then
    insert into public.follow_requests (from_id, to_id) values (v_uid, p_target) on conflict do nothing;
    return 'requested';
  end if;

  insert into public.follows (follower_id, following_id) values (v_uid, p_target) on conflict do nothing;
  return 'following';
end;
$$;

-- Dejar de seguir (o cancelar una solicitud pendiente).
create or replace function public.unfollow_user(p_target uuid)
returns void language plpgsql security definer set search_path = ''
as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'zone_auth'; end if;
  delete from public.follows where follower_id = v_uid and following_id = p_target;
  delete from public.follow_requests where from_id = v_uid and to_id = p_target;
end;
$$;

-- Aceptar o rechazar una solicitud que recibiste.
create or replace function public.respond_follow_request(p_from uuid, p_accept boolean)
returns void language plpgsql security definer set search_path = ''
as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'zone_auth'; end if;

  delete from public.follow_requests where from_id = p_from and to_id = v_uid;
  if not found then raise exception 'zone_no_request'; end if;

  if p_accept and not public.is_blocked_between(p_from, v_uid) then
    insert into public.follows (follower_id, following_id) values (p_from, v_uid) on conflict do nothing;
  end if;
end;
$$;

-- Quitar a alguien de tus seguidores.
create or replace function public.remove_follower(p_follower uuid)
returns void language plpgsql security definer set search_path = ''
as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'zone_auth'; end if;
  delete from public.follows where follower_id = p_follower and following_id = v_uid;
end;
$$;

-- Bloquear: además corta cualquier relación de seguimiento entre ambos.
create or replace function public.block_user(p_target uuid)
returns void language plpgsql security definer set search_path = ''
as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'zone_auth'; end if;
  if v_uid = p_target then raise exception 'zone_self'; end if;
  if not exists (select 1 from public.profiles where id = p_target) then raise exception 'zone_not_found'; end if;

  insert into public.blocks (blocker_id, blocked_id) values (v_uid, p_target) on conflict do nothing;
  delete from public.follows
    where (follower_id = v_uid and following_id = p_target) or (follower_id = p_target and following_id = v_uid);
  delete from public.follow_requests
    where (from_id = v_uid and to_id = p_target) or (from_id = p_target and to_id = v_uid);
end;
$$;

create or replace function public.unblock_user(p_target uuid)
returns void language plpgsql security definer set search_path = ''
as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'zone_auth'; end if;
  delete from public.blocks where blocker_id = v_uid and blocked_id = p_target;
end;
$$;

-- ---------- Permisos de las funciones ----------
revoke all on function public.follows_counters()            from public, anon, authenticated;
revoke all on function public.accept_pending_on_public()    from public, anon, authenticated;

revoke all on function public.is_blocked_between(uuid, uuid) from public, anon;
revoke all on function public.has_blocked(uuid, uuid)        from public, anon;
revoke all on function public.is_following(uuid, uuid)       from public, anon;
revoke all on function public.can_view_content(uuid, uuid)   from public, anon;
grant execute on function public.is_blocked_between(uuid, uuid) to authenticated;
grant execute on function public.has_blocked(uuid, uuid)        to authenticated;
grant execute on function public.is_following(uuid, uuid)       to authenticated;
grant execute on function public.can_view_content(uuid, uuid)   to authenticated;

revoke all on function public.follow_user(uuid)                      from public, anon;
revoke all on function public.unfollow_user(uuid)                    from public, anon;
revoke all on function public.respond_follow_request(uuid, boolean)  from public, anon;
revoke all on function public.remove_follower(uuid)                  from public, anon;
revoke all on function public.block_user(uuid)                       from public, anon;
revoke all on function public.unblock_user(uuid)                     from public, anon;
grant execute on function public.follow_user(uuid)                      to authenticated;
grant execute on function public.unfollow_user(uuid)                    to authenticated;
grant execute on function public.respond_follow_request(uuid, boolean)  to authenticated;
grant execute on function public.remove_follower(uuid)                  to authenticated;
grant execute on function public.block_user(uuid)                       to authenticated;
grant execute on function public.unblock_user(uuid)                     to authenticated;

-- =====================================================================
-- SEGURIDAD de las tablas: solo lectura, y solo lo que corresponde
-- =====================================================================
alter table public.follows         enable row level security;
alter table public.follow_requests enable row level security;
alter table public.blocks          enable row level security;

revoke all on public.follows, public.follow_requests, public.blocks from anon, authenticated;
grant select on public.follows, public.follow_requests, public.blocks to authenticated;

-- Listas de seguidores/seguidos: las ves si te involucran o si puedes ver a esa persona
-- (cuentas privadas: solo sus seguidores).
drop policy if exists follows_select on public.follows;
create policy follows_select on public.follows
  for select to authenticated
  using (
    follower_id = (select auth.uid())
    or following_id = (select auth.uid())
    or public.can_view_content((select auth.uid()), follower_id)
    or public.can_view_content((select auth.uid()), following_id)
  );

-- Solicitudes: solo quien las envió y quien las recibió.
drop policy if exists follow_requests_select on public.follow_requests;
create policy follow_requests_select on public.follow_requests
  for select to authenticated
  using (from_id = (select auth.uid()) or to_id = (select auth.uid()));

-- Bloqueos: solo ves los que hiciste tú (el bloqueado no se entera).
drop policy if exists blocks_select_own on public.blocks;
create policy blocks_select_own on public.blocks
  for select to authenticated
  using (blocker_id = (select auth.uid()));

-- Quien te bloqueó deja de ver tu perfil (tú sí ves el de las personas que bloqueaste).
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or not public.has_blocked(id, (select auth.uid())));
