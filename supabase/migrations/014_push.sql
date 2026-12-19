-- =====================================================================
-- ZONE · Migración 014 · Notificaciones push (avisos fuera de la app)
-- Pégala en Supabase → SQL Editor → Run (después de la 013).
-- Se puede ejecutar varias veces sin romper nada.
--
-- Cómo funciona (todo gratis, sin servidores extra):
--  1) La app guarda el "token" del celular con register_push_token().
--  2) Un trigger en messages y otro en notifications llaman a send_push().
--  3) send_push() usa pg_net para pedirle a Expo que entregue el aviso
--     (Expo → Firebase → el celular).
-- Respeta: chats silenciados, "pausar todo", interruptor de mensajes y bloqueos.
-- Un fallo de envío NUNCA impide enviar un mensaje ni crear una notificación.
-- =====================================================================

create extension if not exists pg_net with schema extensions;

-- ---------- Tokens de dispositivo ----------
create table if not exists public.push_tokens (
  token      text primary key check (char_length(token) between 20 and 200),
  user_id    uuid not null references public.profiles (id) on delete cascade,
  platform   text not null default 'android' check (platform in ('android', 'ios')),
  updated_at timestamptz not null default now()
);
create index if not exists push_tokens_user_idx on public.push_tokens (user_id);

alter table public.push_tokens enable row level security;
revoke all on public.push_tokens from anon, authenticated;   -- solo se toca con las funciones de abajo

-- Registrar (o mover a esta cuenta) el token de este celular.
create or replace function public.register_push_token(p_token text, p_platform text default 'android')
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'No has iniciado sesión.'; end if;
  if p_token is null or p_token !~ '^Expo(nent)?PushToken\[[A-Za-z0-9_\-]+\]$' then
    raise exception 'Token no válido.';
  end if;
  insert into public.push_tokens (token, user_id, platform)
  values (p_token, auth.uid(), case when p_platform = 'ios' then 'ios' else 'android' end)
  on conflict (token) do update
    set user_id = auth.uid(), platform = excluded.platform, updated_at = now();
end $$;

-- Quitar el token al cerrar sesión (ese celular deja de recibir avisos de esta cuenta).
create or replace function public.unregister_push_token(p_token text)
returns void language sql security definer set search_path = '' as $$
  delete from public.push_tokens where token = p_token and user_id = auth.uid();
$$;

revoke all on function public.register_push_token(text, text) from public, anon;
grant execute on function public.register_push_token(text, text) to authenticated;
revoke all on function public.unregister_push_token(text) from public, anon;
grant execute on function public.unregister_push_token(text) to authenticated;

-- ---------- Envío (interno) ----------
create or replace function public.send_push(p_user uuid, p_title text, p_body text, p_data jsonb default '{}'::jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare v_msgs jsonb;
begin
  select coalesce(jsonb_agg(jsonb_build_object(
           'to', token, 'title', left(p_title, 60), 'body', left(p_body, 140), 'data', p_data,
           'sound', 'default', 'priority', 'high', 'channelId', 'default')), '[]'::jsonb)
    into v_msgs from public.push_tokens where user_id = p_user;
  if jsonb_array_length(v_msgs) = 0 then return; end if;
  perform net.http_post(
    url     := 'https://exp.host/--/api/v2/push/send',
    body    := v_msgs,
    headers := '{"Content-Type":"application/json","Accept":"application/json"}'::jsonb
  );
exception when others then
  null;  -- un fallo de envío nunca debe romper la acción del usuario
end $$;
revoke all on function public.send_push(uuid, text, text, jsonb) from public, anon, authenticated;

-- ---------- Aviso por cada mensaje nuevo ----------
create or replace function public.push_on_message() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  r record;
  v_name text;
  v_conv public.conversations;
  v_title text;
  v_body text;
begin
  select coalesce(nullif(display_name, ''), username) into v_name from public.profiles where id = new.sender_id;
  select * into v_conv from public.conversations where id = new.conversation_id;
  v_body := case new.message_type
    when 'text'  then coalesce(new.content, '')
    when 'image' then '📷 Foto'
    when 'video' then '🎥 Video'
    when 'audio' then '🎤 Nota de voz'
    when 'post'  then 'Compartió una publicación'
    else '📎 Archivo' end;
  if v_conv.type = 'group' then
    v_title := coalesce(v_conv.name, 'Grupo');
    v_body := coalesce(v_name, '') || ': ' || v_body;
  else
    v_title := coalesce(v_name, 'ZONE');
  end if;

  for r in
    select p.user_id
      from public.conversation_participants p
      left join public.user_settings s on s.user_id = p.user_id
     where p.conversation_id = new.conversation_id
       and p.user_id <> new.sender_id
       and not p.muted
       and coalesce(not s.notify_paused, true)
       and coalesce(s.notify_messages, true)
       and not public.is_blocked_between(p.user_id, new.sender_id)
  loop
    perform public.send_push(r.user_id, v_title, v_body,
      jsonb_build_object('url', '/chat/' || new.conversation_id::text));
  end loop;
  return new;
exception when others then
  return new;
end $$;
drop trigger if exists push_message on public.messages;
create trigger push_message after insert on public.messages
  for each row execute function public.push_on_message();
revoke all on function public.push_on_message() from public, anon, authenticated;

-- ---------- Aviso por cada notificación (me gusta, comentarios, seguidores...) ----------
-- Los mensajes no pasan por aquí: tienen su propio aviso (arriba) y llegan siempre.
create or replace function public.push_on_notification() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_name text;
  v_user text;
  v_title text;
  v_body text;
  v_url text;
begin
  if new.type = 'message' then return new; end if;
  if new.sender_id is not null then
    select coalesce(nullif(display_name, ''), username), username into v_name, v_user
      from public.profiles where id = new.sender_id;
  end if;
  v_title := coalesce(v_name, 'ZONE');
  v_url := '/notifications';
  case new.type
    when 'follow'         then v_body := 'empezó a seguirte';        v_url := '/user/' || coalesce(v_user, '');
    when 'follow_request' then v_body := 'quiere seguirte';          v_url := '/user/' || coalesce(v_user, '');
    when 'like'           then v_body := 'le gustó tu publicación';  v_url := '/post/' || coalesce(new.reference_id::text, '');
    when 'comment'        then v_body := 'comentó tu publicación';   v_url := '/post/' || coalesce(new.reference_id::text, '');
    when 'mention'        then v_body := 'te mencionó';              v_url := '/post/' || coalesce(new.reference_id::text, '');
    when 'verified'       then v_body := '¡Tu cuenta ya tiene la Z azul!'; v_url := '/settings/verification';
    when 'verification_rejected' then v_body := 'No pudimos aprobar tu solicitud de verificación'; v_url := '/settings/verification';
    else return new;
  end case;
  if v_url in ('/user/', '/post/') then v_url := '/notifications'; end if;
  perform public.send_push(new.recipient_id, v_title, v_body, jsonb_build_object('url', v_url));
  return new;
exception when others then
  return new;
end $$;
drop trigger if exists push_notification on public.notifications;
create trigger push_notification after insert on public.notifications
  for each row execute function public.push_on_notification();
revoke all on function public.push_on_notification() from public, anon, authenticated;

-- ---------- Novedades para todos (solo desde el SQL Editor, tú como administrador) ----------
--   select public.broadcast_push('Novedades de ZONE', 'Ya puedes ...');
-- Devuelve cuántos celulares recibirán el aviso. Respeta "pausar todo".
create or replace function public.broadcast_push(p_title text, p_body text, p_url text default '/notifications')
returns integer language plpgsql security definer set search_path = '' as $$
declare
  v_batch jsonb;
  v_count integer := 0;
begin
  if p_title is null or btrim(p_title) = '' or p_body is null or btrim(p_body) = '' then
    raise exception 'Escribe un título y un texto.';
  end if;
  for v_batch in
    select jsonb_agg(jsonb_build_object(
             'to', t.token, 'title', left(p_title, 60), 'body', left(p_body, 140),
             'data', jsonb_build_object('url', p_url), 'sound', 'default', 'channelId', 'default'))
      from (
        select k.token, (row_number() over (order by k.token) - 1) / 100 as grp
          from public.push_tokens k
          left join public.user_settings s on s.user_id = k.user_id
         where coalesce(not s.notify_paused, true)
      ) t
     group by t.grp
  loop
    perform net.http_post(
      url     := 'https://exp.host/--/api/v2/push/send',
      body    := v_batch,
      headers := '{"Content-Type":"application/json","Accept":"application/json"}'::jsonb
    );
    v_count := v_count + jsonb_array_length(v_batch);
  end loop;
  return v_count;
end $$;
revoke all on function public.broadcast_push(text, text, text) from public, anon, authenticated;
