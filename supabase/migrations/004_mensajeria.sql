-- =====================================================================
-- ZONE · Migración 004 · Mensajería (chats directos y grupos)
-- Pégala en Supabase → SQL Editor → Run (después de la 003).
-- Se puede ejecutar varias veces sin romper nada.
--
-- Seguridad:
--  * Solo los participantes ven una conversación y sus mensajes (RLS).
--  * Nadie escribe directamente en las tablas: todo pasa por funciones
--    (RPC) que revisan bloqueos, privacidad y permisos.
--  * Los archivos del chat van a un bucket PRIVADO (`chat`).
-- =====================================================================

-- ---------- Tablas ----------
create table if not exists public.conversations (
  id               uuid primary key default gen_random_uuid(),
  type             text not null check (type in ('direct', 'group')),
  name             text check (name is null or char_length(name) between 1 and 50),
  photo_path       text,
  created_by       uuid not null references public.profiles (id) on delete cascade,
  direct_key       text unique,            -- solo chats directos: evita duplicados
  last_message     text,
  last_message_at  timestamptz,
  created_at       timestamptz not null default now(),
  constraint conv_group_name check (type = 'direct' or name is not null),
  constraint conv_direct_key check ((type = 'direct') = (direct_key is not null))
);

create table if not exists public.conversation_participants (
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  user_id         uuid not null references public.profiles (id) on delete cascade,
  role            text not null default 'member' check (role in ('member', 'admin')),
  joined_at       timestamptz not null default now(),
  last_read_at    timestamptz not null default now(),
  muted           boolean not null default false,
  primary key (conversation_id, user_id)
);
create index if not exists participants_user_idx on public.conversation_participants (user_id);

create table if not exists public.messages (
  id              uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  sender_id       uuid not null references public.profiles (id) on delete cascade,
  content         text check (content is null or char_length(content) <= 4000),
  message_type    text not null default 'text'
                  check (message_type in ('text', 'image', 'video', 'audio', 'post', 'file')),
  media_path      text,
  shared_post_id  uuid references public.posts (id) on delete set null,
  reply_to_id     uuid references public.messages (id) on delete set null,
  created_at      timestamptz not null default clock_timestamp(),
  deleted_at      timestamptz,
  constraint msg_text_has_content check (
    deleted_at is not null
    or (message_type = 'text' and char_length(btrim(coalesce(content, ''))) > 0)
    or (message_type in ('image', 'video', 'audio', 'file') and media_path is not null)
    or (message_type = 'post' and shared_post_id is not null)
  )
);
-- (por si la tabla ya existía) la hora del mensaje es la hora real, no la del inicio de la transacción
alter table public.messages alter column created_at set default clock_timestamp();
create index if not exists messages_conv_idx on public.messages (conversation_id, created_at desc);

-- ---------- Ayudantes ----------
create or replace function public.is_conversation_member(p_conv uuid, p_user uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.conversation_participants
                 where conversation_id = p_conv and user_id = p_user);
$$;

-- Versión con texto, para las políticas de Storage (ruta = "<conversación>/<usuario>/archivo").
create or replace function public.is_conversation_member_text(p_conv text, p_user uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.conversation_participants
                 where conversation_id::text = p_conv and user_id = p_user);
$$;

-- ---------- Funciones (RPC) ----------
-- Abre (o reutiliza) el chat directo con otra persona.
create or replace function public.start_direct_conversation(p_other uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_key text;
  v_id uuid;
  v_allow text;
begin
  if v_uid is null then raise exception 'zone_not_authenticated'; end if;
  if p_other is null or p_other = v_uid then raise exception 'zone_invalid_target'; end if;
  if not exists (select 1 from public.profiles where id = p_other) then raise exception 'zone_user_not_found'; end if;
  if public.is_blocked_between(v_uid, p_other) then raise exception 'zone_blocked'; end if;

  v_key := least(v_uid::text, p_other::text) || '_' || greatest(v_uid::text, p_other::text);
  select id into v_id from public.conversations where direct_key = v_key;
  if v_id is not null then return v_id; end if;

  -- Privacidad: quién puede escribirle a la otra persona
  select allow_messages_from into v_allow from public.user_settings where user_id = p_other;
  v_allow := coalesce(v_allow, 'everyone');
  if v_allow = 'none' then raise exception 'zone_messages_disabled'; end if;
  if v_allow = 'followers' and not public.is_following(v_uid, p_other) then
    raise exception 'zone_messages_followers_only';
  end if;

  insert into public.conversations (type, created_by, direct_key)
    values ('direct', v_uid, v_key) returning id into v_id;
  insert into public.conversation_participants (conversation_id, user_id)
    values (v_id, v_uid), (v_id, p_other);
  return v_id;
end $$;

-- Crea un grupo (hasta 50 personas contigo incluido).
create or replace function public.create_group(p_name text, p_members uuid[])
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_id uuid;
  v_m uuid;
  v_name text := btrim(coalesce(p_name, ''));
begin
  if v_uid is null then raise exception 'zone_not_authenticated'; end if;
  if char_length(v_name) not between 1 and 50 then raise exception 'zone_invalid_name'; end if;
  if coalesce(array_length(p_members, 1), 0) > 49 then raise exception 'zone_group_too_large'; end if;

  insert into public.conversations (type, name, created_by) values ('group', v_name, v_uid) returning id into v_id;
  insert into public.conversation_participants (conversation_id, user_id, role) values (v_id, v_uid, 'admin');

  foreach v_m in array coalesce(p_members, '{}') loop
    if v_m <> v_uid
       and exists (select 1 from public.profiles where id = v_m)
       and not public.is_blocked_between(v_uid, v_m) then
      insert into public.conversation_participants (conversation_id, user_id)
        values (v_id, v_m) on conflict do nothing;
    end if;
  end loop;
  return v_id;
end $$;

create or replace function public.add_group_members(p_conv uuid, p_members uuid[])
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_m uuid;
  v_total int;
begin
  if not exists (select 1 from public.conversation_participants cp
                 join public.conversations c on c.id = cp.conversation_id
                 where cp.conversation_id = p_conv and cp.user_id = v_uid
                   and cp.role = 'admin' and c.type = 'group') then
    raise exception 'zone_forbidden';
  end if;
  select count(*) into v_total from public.conversation_participants where conversation_id = p_conv;
  if v_total + coalesce(array_length(p_members, 1), 0) > 50 then raise exception 'zone_group_too_large'; end if;

  foreach v_m in array coalesce(p_members, '{}') loop
    if exists (select 1 from public.profiles where id = v_m)
       and not public.is_blocked_between(v_uid, v_m) then
      insert into public.conversation_participants (conversation_id, user_id)
        values (p_conv, v_m) on conflict do nothing;
    end if;
  end loop;
end $$;

create or replace function public.remove_group_member(p_conv uuid, p_user uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_user = auth.uid() then raise exception 'zone_use_leave'; end if;
  if not exists (select 1 from public.conversation_participants cp
                 join public.conversations c on c.id = cp.conversation_id
                 where cp.conversation_id = p_conv and cp.user_id = auth.uid()
                   and cp.role = 'admin' and c.type = 'group') then
    raise exception 'zone_forbidden';
  end if;
  delete from public.conversation_participants where conversation_id = p_conv and user_id = p_user;
end $$;

create or replace function public.rename_group(p_conv uuid, p_name text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_name text := btrim(coalesce(p_name, ''));
begin
  if char_length(v_name) not between 1 and 50 then raise exception 'zone_invalid_name'; end if;
  if not exists (select 1 from public.conversation_participants cp
                 join public.conversations c on c.id = cp.conversation_id
                 where cp.conversation_id = p_conv and cp.user_id = auth.uid()
                   and cp.role = 'admin' and c.type = 'group') then
    raise exception 'zone_forbidden';
  end if;
  update public.conversations set name = v_name where id = p_conv;
end $$;

-- Salir de un chat. Si queda un grupo sin admin, el miembro más antiguo pasa a admin.
-- Si ya no queda nadie, la conversación se elimina.
create or replace function public.leave_conversation(p_conv uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid();
begin
  if not public.is_conversation_member(p_conv, v_uid) then raise exception 'zone_forbidden'; end if;
  delete from public.conversation_participants where conversation_id = p_conv and user_id = v_uid;
  if not exists (select 1 from public.conversation_participants where conversation_id = p_conv) then
    delete from public.conversations where id = p_conv;
  elsif not exists (select 1 from public.conversation_participants where conversation_id = p_conv and role = 'admin') then
    update public.conversation_participants set role = 'admin'
     where (conversation_id, user_id) = (
       select conversation_id, user_id from public.conversation_participants
       where conversation_id = p_conv order by joined_at limit 1);
  end if;
end $$;

-- Envía un mensaje (único camino para escribir en `messages`).
create or replace function public.send_message(
  p_conv uuid,
  p_content text default null,
  p_type text default 'text',
  p_media_path text default null,
  p_shared_post_id uuid default null,
  p_reply_to uuid default null
) returns public.messages language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_type text;
  v_other uuid;
  v_msg public.messages;
  v_preview text;
begin
  if v_uid is null then raise exception 'zone_not_authenticated'; end if;
  if not public.is_conversation_member(p_conv, v_uid) then raise exception 'zone_forbidden'; end if;

  select type into v_type from public.conversations where id = p_conv;
  if v_type = 'direct' then
    select user_id into v_other from public.conversation_participants
     where conversation_id = p_conv and user_id <> v_uid;
    if v_other is null then raise exception 'zone_forbidden'; end if;   -- el otro ya salió
    if public.is_blocked_between(v_uid, v_other) then raise exception 'zone_blocked'; end if;
  end if;

  if p_media_path is not null and p_media_path not like p_conv::text || '/' || v_uid::text || '/%' then
    raise exception 'zone_invalid_media';
  end if;
  if p_shared_post_id is not null and not exists (
       select 1 from public.posts po where po.id = p_shared_post_id
         and public.can_view_post(v_uid, po.user_id, po.visibility)) then
    raise exception 'zone_invalid_post';
  end if;
  if p_reply_to is not null and not exists (
       select 1 from public.messages where id = p_reply_to and conversation_id = p_conv) then
    raise exception 'zone_invalid_reply';
  end if;

  insert into public.messages (conversation_id, sender_id, content, message_type, media_path, shared_post_id, reply_to_id)
  values (p_conv, v_uid, nullif(btrim(coalesce(p_content, '')), ''), p_type, p_media_path, p_shared_post_id, p_reply_to)
  returning * into v_msg;

  v_preview := case v_msg.message_type
    when 'text'  then left(v_msg.content, 120)
    when 'image' then 'Foto'
    when 'video' then 'Video'
    when 'audio' then 'Mensaje de voz'
    when 'post'  then 'Publicación compartida'
    else 'Archivo' end;
  update public.conversations set last_message = v_preview, last_message_at = v_msg.created_at where id = p_conv;
  -- Quien escribe ya leyó hasta aquí
  update public.conversation_participants set last_read_at = v_msg.created_at
   where conversation_id = p_conv and user_id = v_uid;
  return v_msg;
end $$;

create or replace function public.mark_conversation_read(p_conv uuid)
returns void language sql security definer set search_path = '' as $$
  update public.conversation_participants set last_read_at = clock_timestamp()
   where conversation_id = p_conv and user_id = auth.uid();
$$;

-- Borra un mensaje propio (queda el hueco "mensaje eliminado").
create or replace function public.delete_message(p_msg uuid)
returns void language sql security definer set search_path = '' as $$
  update public.messages
     set deleted_at = now(), content = null, media_path = null, shared_post_id = null
   where id = p_msg and sender_id = auth.uid() and deleted_at is null;
$$;

-- Bandeja de entrada del usuario actual (se ejecuta con sus permisos → respeta RLS).
create or replace function public.my_conversations()
returns table (
  id uuid, type text, name text, photo_path text,
  last_message text, last_message_at timestamptz, unread_count bigint, muted boolean,
  other_id uuid, other_username text, other_display_name text,
  other_photo_url text, other_is_verified boolean, other_is_online boolean
) language sql stable security invoker set search_path = '' as $$
  select c.id, c.type, c.name, c.photo_path, c.last_message, c.last_message_at,
         (select count(*) from public.messages m
           where m.conversation_id = c.id and m.sender_id <> auth.uid()
             and m.deleted_at is null and m.created_at > me.last_read_at),
         me.muted,
         o.id, o.username, o.display_name, o.photo_url, o.is_verified, o.is_online
  from public.conversation_participants me
  join public.conversations c on c.id = me.conversation_id
  left join public.conversation_participants op
         on c.type = 'direct' and op.conversation_id = c.id and op.user_id <> auth.uid()
  left join public.profiles o on o.id = op.user_id
  where me.user_id = auth.uid()
  order by coalesce(c.last_message_at, c.created_at) desc;
$$;

-- ---------- Permisos de funciones ----------
revoke all on function public.is_conversation_member(uuid, uuid)       from public, anon;
revoke all on function public.is_conversation_member_text(text, uuid)  from public, anon;
grant execute on function public.is_conversation_member(uuid, uuid)       to authenticated;
grant execute on function public.is_conversation_member_text(text, uuid)  to authenticated;

revoke all on function public.start_direct_conversation(uuid)         from public, anon;
revoke all on function public.create_group(text, uuid[])              from public, anon;
revoke all on function public.add_group_members(uuid, uuid[])         from public, anon;
revoke all on function public.remove_group_member(uuid, uuid)         from public, anon;
revoke all on function public.rename_group(uuid, text)                from public, anon;
revoke all on function public.leave_conversation(uuid)                from public, anon;
revoke all on function public.send_message(uuid, text, text, text, uuid, uuid) from public, anon;
revoke all on function public.mark_conversation_read(uuid)            from public, anon;
revoke all on function public.delete_message(uuid)                    from public, anon;
revoke all on function public.my_conversations()                      from public, anon;
grant execute on function public.start_direct_conversation(uuid)         to authenticated;
grant execute on function public.create_group(text, uuid[])              to authenticated;
grant execute on function public.add_group_members(uuid, uuid[])         to authenticated;
grant execute on function public.remove_group_member(uuid, uuid)         to authenticated;
grant execute on function public.rename_group(uuid, text)                to authenticated;
grant execute on function public.leave_conversation(uuid)                to authenticated;
grant execute on function public.send_message(uuid, text, text, text, uuid, uuid) to authenticated;
grant execute on function public.mark_conversation_read(uuid)            to authenticated;
grant execute on function public.delete_message(uuid)                    to authenticated;
grant execute on function public.my_conversations()                      to authenticated;

-- ---------- RLS ----------
alter table public.conversations              enable row level security;
alter table public.conversation_participants  enable row level security;
alter table public.messages                   enable row level security;

revoke all on public.conversations, public.conversation_participants, public.messages from anon, authenticated;
grant select on public.conversations, public.conversation_participants, public.messages to authenticated;
grant update (muted) on public.conversation_participants to authenticated;

drop policy if exists conv_select on public.conversations;
create policy conv_select on public.conversations
  for select to authenticated using (public.is_conversation_member(id, (select auth.uid())));

drop policy if exists participants_select on public.conversation_participants;
create policy participants_select on public.conversation_participants
  for select to authenticated using (public.is_conversation_member(conversation_id, (select auth.uid())));

drop policy if exists participants_update_own on public.conversation_participants;
create policy participants_update_own on public.conversation_participants
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

drop policy if exists messages_select on public.messages;
create policy messages_select on public.messages
  for select to authenticated using (public.is_conversation_member(conversation_id, (select auth.uid())));

-- ---------- Tiempo real (los mensajes nuevos llegan solos a la app) ----------
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (select 1 from pg_publication_tables
                   where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'messages') then
      alter publication supabase_realtime add table public.messages;
    end if;
    if not exists (select 1 from pg_publication_tables
                   where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'conversation_participants') then
      alter publication supabase_realtime add table public.conversation_participants;
    end if;
  end if;
end $$;

-- ---------- Storage: bucket PRIVADO para archivos del chat ----------
-- Ruta: <id de conversación>/<id de usuario>/<archivo>
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('chat', 'chat', false, 52428800,
        array['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/quicktime',
              'audio/mpeg', 'audio/mp4', 'audio/aac', 'audio/m4a', 'audio/x-m4a'])
on conflict (id) do update
  set public = false, file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists zone_chat_insert on storage.objects;
create policy zone_chat_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'chat'
    and (storage.foldername(name))[2] = (select auth.uid())::text
    and public.is_conversation_member_text((storage.foldername(name))[1], (select auth.uid()))
  );

drop policy if exists zone_chat_select on storage.objects;
create policy zone_chat_select on storage.objects
  for select to authenticated
  using (
    bucket_id = 'chat'
    and public.is_conversation_member_text((storage.foldername(name))[1], (select auth.uid()))
  );

drop policy if exists zone_chat_delete on storage.objects;
create policy zone_chat_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'chat' and (storage.foldername(name))[2] = (select auth.uid())::text);
