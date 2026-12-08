-- =====================================================================
-- ZONE · Migración 005 · Notificaciones
-- Pégala en Supabase → SQL Editor → Run (después de la 004).
-- Se puede ejecutar varias veces sin romper nada.
--
-- Las notificaciones las crean TRIGGERS automáticos en el servidor:
-- la app nunca puede crear una (ni falsa ni a nombre de otro).
-- Respetan: bloqueos, "pausar todo" y cada interruptor de user_settings.
-- La app solo puede leer las suyas, marcarlas como leídas y borrarlas.
-- =====================================================================

create table if not exists public.notifications (
  id           uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.profiles (id) on delete cascade,
  sender_id    uuid not null references public.profiles (id) on delete cascade,
  type         text not null check (type in ('follow', 'follow_request', 'like', 'comment', 'message', 'mention')),
  reference_id uuid,                       -- publicación (like/comentario) o conversación (mensaje)
  is_read      boolean not null default false,
  created_at   timestamptz not null default clock_timestamp(),
  check (recipient_id <> sender_id)
);
create index if not exists notifications_recipient_idx on public.notifications (recipient_id, created_at desc);
create index if not exists notifications_unread_idx    on public.notifications (recipient_id) where not is_read;

-- Evita repetidos: un solo aviso de seguidor/solicitud/like por persona y objeto,
-- y un solo aviso de mensaje SIN LEER por persona y conversación (no se llena de spam).
create unique index if not exists notifications_dedupe_idx
  on public.notifications (recipient_id, sender_id, type, coalesce(reference_id, '00000000-0000-0000-0000-000000000000'::uuid))
  where type in ('follow', 'follow_request', 'like');
create unique index if not exists notifications_unread_message_idx
  on public.notifications (recipient_id, sender_id, reference_id)
  where type = 'message' and not is_read;

-- ---------- Creación central (solo la usan los triggers) ----------
create or replace function public.create_notification(p_recipient uuid, p_sender uuid, p_type text, p_ref uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  s public.user_settings;
  v_enabled boolean;
begin
  if p_recipient is null or p_sender is null or p_recipient = p_sender then return; end if;
  if public.is_blocked_between(p_recipient, p_sender) then return; end if;

  select * into s from public.user_settings where user_id = p_recipient;
  if found then
    if s.notify_paused then return; end if;
    v_enabled := case p_type
      when 'like'           then s.notify_likes
      when 'comment'        then s.notify_comments
      when 'follow'         then s.notify_follows
      when 'follow_request' then s.notify_follow_requests
      when 'message'        then s.notify_messages
      when 'mention'        then s.notify_mentions
      else true end;
    if not v_enabled then return; end if;
  end if;

  insert into public.notifications (recipient_id, sender_id, type, reference_id)
  values (p_recipient, p_sender, p_type, p_ref)
  on conflict do nothing;
end $$;

-- ---------- Triggers ----------
create or replace function public.notify_on_follow() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform public.create_notification(new.following_id, new.follower_id, 'follow', null);
  return new;
end $$;
drop trigger if exists notify_follow on public.follows;
create trigger notify_follow after insert on public.follows
  for each row execute function public.notify_on_follow();

-- Al dejar de seguir se retira el aviso (así no se acumulan si alguien sigue/deja de seguir).
create or replace function public.unnotify_on_unfollow() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.notifications
   where recipient_id = old.following_id and sender_id = old.follower_id and type = 'follow';
  return old;
end $$;
drop trigger if exists unnotify_follow on public.follows;
create trigger unnotify_follow after delete on public.follows
  for each row execute function public.unnotify_on_unfollow();

create or replace function public.notify_on_follow_request() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform public.create_notification(new.to_id, new.from_id, 'follow_request', null);
  return new;
end $$;
drop trigger if exists notify_follow_request on public.follow_requests;
create trigger notify_follow_request after insert on public.follow_requests
  for each row execute function public.notify_on_follow_request();

-- Al aceptar, rechazar o cancelar la solicitud, el aviso de solicitud desaparece.
create or replace function public.unnotify_on_request_done() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.notifications
   where recipient_id = old.to_id and sender_id = old.from_id and type = 'follow_request';
  return old;
end $$;
drop trigger if exists unnotify_follow_request on public.follow_requests;
create trigger unnotify_follow_request after delete on public.follow_requests
  for each row execute function public.unnotify_on_request_done();

create or replace function public.notify_on_like() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_owner uuid;
begin
  select user_id into v_owner from public.posts where id = new.post_id;
  perform public.create_notification(v_owner, new.user_id, 'like', new.post_id);
  return new;
end $$;
drop trigger if exists notify_like on public.post_likes;
create trigger notify_like after insert on public.post_likes
  for each row execute function public.notify_on_like();

create or replace function public.unnotify_on_unlike() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.notifications
   where sender_id = old.user_id and type = 'like' and reference_id = old.post_id;
  return old;
end $$;
drop trigger if exists unnotify_like on public.post_likes;
create trigger unnotify_like after delete on public.post_likes
  for each row execute function public.unnotify_on_unlike();

create or replace function public.notify_on_comment() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_owner uuid;
begin
  select user_id into v_owner from public.posts where id = new.post_id;
  perform public.create_notification(v_owner, new.user_id, 'comment', new.post_id);
  return new;
end $$;
drop trigger if exists notify_comment on public.comments;
create trigger notify_comment after insert on public.comments
  for each row execute function public.notify_on_comment();

-- Mensajes: un aviso por conversación mientras siga sin leerse; respeta chats silenciados.
create or replace function public.notify_on_message() returns trigger
language plpgsql security definer set search_path = '' as $$
declare r record;
begin
  for r in
    select user_id from public.conversation_participants
     where conversation_id = new.conversation_id and user_id <> new.sender_id and not muted
  loop
    perform public.create_notification(r.user_id, new.sender_id, 'message', new.conversation_id);
  end loop;
  return new;
end $$;
drop trigger if exists notify_message on public.messages;
create trigger notify_message after insert on public.messages
  for each row execute function public.notify_on_message();

-- Al leer la conversación, sus avisos de mensaje se marcan como leídos.
create or replace function public.mark_conversation_read(p_conv uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.conversation_participants set last_read_at = clock_timestamp()
   where conversation_id = p_conv and user_id = auth.uid();
  update public.notifications set is_read = true
   where recipient_id = auth.uid() and type = 'message' and reference_id = p_conv and not is_read;
end $$;

-- ---------- Permisos ----------
revoke all on function public.create_notification(uuid, uuid, text, uuid) from public, anon, authenticated;
revoke all on function public.notify_on_follow()           from public, anon, authenticated;
revoke all on function public.unnotify_on_unfollow()       from public, anon, authenticated;
revoke all on function public.notify_on_follow_request()   from public, anon, authenticated;
revoke all on function public.unnotify_on_request_done()   from public, anon, authenticated;
revoke all on function public.notify_on_like()             from public, anon, authenticated;
revoke all on function public.unnotify_on_unlike()         from public, anon, authenticated;
revoke all on function public.notify_on_comment()          from public, anon, authenticated;
revoke all on function public.notify_on_message()          from public, anon, authenticated;
revoke all on function public.mark_conversation_read(uuid) from public, anon;
grant execute on function public.mark_conversation_read(uuid) to authenticated;

alter table public.notifications enable row level security;
revoke all on public.notifications from anon, authenticated;
grant select, delete on public.notifications to authenticated;
grant update (is_read) on public.notifications to authenticated;

drop policy if exists notifications_select_own on public.notifications;
create policy notifications_select_own on public.notifications
  for select to authenticated using (recipient_id = (select auth.uid()));
drop policy if exists notifications_update_own on public.notifications;
create policy notifications_update_own on public.notifications
  for update to authenticated
  using (recipient_id = (select auth.uid())) with check (recipient_id = (select auth.uid()));
drop policy if exists notifications_delete_own on public.notifications;
create policy notifications_delete_own on public.notifications
  for delete to authenticated using (recipient_id = (select auth.uid()));

-- ---------- Tiempo real ----------
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables
                     where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'notifications') then
    alter publication supabase_realtime add table public.notifications;
  end if;
end $$;
