-- =====================================================================
-- ZONE · Migración 020 · Avisos privados (ocultar el texto del mensaje en la notificación)
-- Pégala en Supabase → SQL Editor → Run (después de la 019). Se puede ejecutar varias veces.
--
-- Nuevo ajuste notify_message_preview (por defecto: sí se muestra el texto).
-- Si una persona lo apaga, su notificación de mensaje dice solo "Nuevo mensaje".
-- =====================================================================

alter table public.user_settings add column if not exists notify_message_preview boolean not null default true;
grant update (notify_message_preview) on public.user_settings to authenticated;

create or replace function public.push_on_message() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  r record;
  v_name text;
  v_conv public.conversations;
  v_title text;
  v_body text;
  v_text text;
begin
  select coalesce(nullif(display_name, ''), username) into v_name from public.profiles where id = new.sender_id;
  select * into v_conv from public.conversations where id = new.conversation_id;
  v_text := case new.message_type
    when 'text'  then coalesce(new.content, '')
    when 'image' then '📷 Foto'
    when 'video' then '🎥 Video'
    when 'audio' then '🎤 Nota de voz'
    when 'post'  then 'Compartió una publicación'
    else '📎 Archivo' end;
  if v_conv.type = 'group' then
    v_title := coalesce(v_conv.name, 'Grupo');
  else
    v_title := coalesce(v_name, 'ZONE');
  end if;

  for r in
    select p.user_id, coalesce(s.notify_message_preview, true) as preview
      from public.conversation_participants p
      left join public.user_settings s on s.user_id = p.user_id
     where p.conversation_id = new.conversation_id
       and p.user_id <> new.sender_id
       and not p.muted
       and coalesce(not s.notify_paused, true)
       and coalesce(s.notify_messages, true)
       and not public.is_blocked_between(p.user_id, new.sender_id)
  loop
    if r.preview then
      v_body := case when v_conv.type = 'group' then coalesce(v_name, '') || ': ' || v_text else v_text end;
    else
      v_body := case when v_conv.type = 'group' then coalesce(v_name, '') || ' envió un mensaje' else 'Nuevo mensaje' end;
    end if;
    perform public.send_push(r.user_id, v_title, v_body, jsonb_build_object('url', '/chat/' || new.conversation_id::text));
  end loop;
  return new;
exception when others then
  return new;
end $$;
revoke all on function public.push_on_message() from public, anon, authenticated;
