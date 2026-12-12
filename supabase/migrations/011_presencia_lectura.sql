-- =====================================================================
-- ZONE · Migración 011 · Presencia ("en línea") y confirmación de lectura de verdad
-- Ejecútala en Supabase → SQL Editor → Run. Se puede repetir sin problema.
--
--  * Ajustes de privacidad que ahora SÍ se cumplen:
--      - "Mostrar estado en línea": si está apagado, nadie ve tu "en línea" ni tu "activo hace…".
--      - "Confirmaciones de lectura": si está apagado, los demás no ven cuándo leíste (✓✓ verde).
--  * La app ya no escribe is_online / last_seen directamente: usa set_presence().
-- =====================================================================

-- ---------- Presencia ----------
revoke update (is_online, last_seen) on public.profiles from authenticated;

create or replace function public.set_presence(p_online boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_show boolean;
begin
  if v_uid is null then raise exception 'zone_not_authenticated'; end if;
  v_show := coalesce((select show_online_status from public.user_settings where user_id = v_uid), true);
  update public.profiles
     set is_online = coalesce(p_online, false) and v_show,
         last_seen = case when v_show then now() else null end
   where id = v_uid;
end $$;
revoke all on function public.set_presence(boolean) from public, anon;
grant execute on function public.set_presence(boolean) to authenticated;

-- Al apagar "Mostrar estado en línea" se borra lo que ya se había publicado.
create or replace function public.hide_presence_when_disabled() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.show_online_status = false and old.show_online_status is distinct from false then
    update public.profiles set is_online = false, last_seen = null where id = new.user_id;
  end if;
  return new;
end $$;
drop trigger if exists user_settings_hide_presence on public.user_settings;
create trigger user_settings_hide_presence after update of show_online_status on public.user_settings
  for each row execute function public.hide_presence_when_disabled();
revoke all on function public.hide_presence_when_disabled() from public, anon, authenticated;

-- ---------- Confirmación de lectura ----------
-- receipt_at = "hasta cuándo leyó" visible para los demás. last_read_at sigue siendo solo para mi contador.
alter table public.conversation_participants add column if not exists receipt_at timestamptz;
update public.conversation_participants set receipt_at = last_read_at where receipt_at is null;
alter table public.conversation_participants alter column receipt_at set default now();
alter table public.conversation_participants alter column receipt_at set not null;

create or replace function public.sync_read_receipt() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.last_read_at is distinct from old.last_read_at
     and coalesce((select read_receipts from public.user_settings where user_id = new.user_id), true) then
    new.receipt_at := new.last_read_at;
  end if;
  return new;
end $$;
drop trigger if exists participants_sync_receipt on public.conversation_participants;
create trigger participants_sync_receipt before update of last_read_at on public.conversation_participants
  for each row execute function public.sync_read_receipt();
revoke all on function public.sync_read_receipt() from public, anon, authenticated;

-- Al volver a activar las confirmaciones se pone al día lo que ya había leído.
create or replace function public.catch_up_receipts() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.read_receipts = true and old.read_receipts is distinct from true then
    update public.conversation_participants set receipt_at = last_read_at where user_id = new.user_id;
  end if;
  return new;
end $$;
drop trigger if exists user_settings_catch_up_receipts on public.user_settings;
create trigger user_settings_catch_up_receipts after update of read_receipts on public.user_settings
  for each row execute function public.catch_up_receipts();
revoke all on function public.catch_up_receipts() from public, anon, authenticated;

-- ---------- Bandeja: "en línea" solo si el aviso es reciente (3 min) ----------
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
         o.id, o.username, o.display_name, o.photo_url, o.is_verified,
         (o.is_online and o.last_seen > now() - interval '3 minutes')
  from public.conversation_participants me
  join public.conversations c on c.id = me.conversation_id
  left join public.conversation_participants op
         on c.type = 'direct' and op.conversation_id = c.id and op.user_id <> auth.uid()
  left join public.profiles o on o.id = op.user_id
  where me.user_id = auth.uid()
  order by coalesce(c.last_message_at, c.created_at) desc;
$$;
revoke all on function public.my_conversations() from public, anon;
grant execute on function public.my_conversations() to authenticated;
