-- Modo descanso: horario en el que no llegan avisos al celular (los avisos se guardan y se ven al abrir la app).
-- quiet_start / quiet_end = minutos desde la medianoche (hora local); quiet_utc_offset = minutos respecto a UTC (Colombia = -300).
alter table public.user_settings
  add column if not exists quiet_hours_enabled boolean not null default false,
  add column if not exists quiet_start smallint not null default 1320 check (quiet_start between 0 and 1439),
  add column if not exists quiet_end   smallint not null default 420  check (quiet_end between 0 and 1439),
  add column if not exists quiet_utc_offset smallint not null default 0 check (quiet_utc_offset between -840 and 840);
grant update (quiet_hours_enabled, quiet_start, quiet_end, quiet_utc_offset) on public.user_settings to authenticated;

create or replace function public.in_quiet_hours(p_user uuid, p_at timestamptz default now())
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((
    select s.quiet_hours_enabled and case
             when s.quiet_start = s.quiet_end then false
             when s.quiet_start < s.quiet_end then m >= s.quiet_start and m < s.quiet_end
             else m >= s.quiet_start or m < s.quiet_end end
      from public.user_settings s,
           lateral (select (extract(hour from l)::int * 60 + extract(minute from l)::int) as m
                      from (select (p_at at time zone 'UTC') + make_interval(mins => s.quiet_utc_offset) as l) x) t
     where s.user_id = p_user
  ), false);
$$;
revoke all on function public.in_quiet_hours(uuid, timestamptz) from public, anon, authenticated;

-- Todo aviso individual pasa por aquí: en horas de descanso no se envía.
create or replace function public.send_push(p_user uuid, p_title text, p_body text, p_data jsonb default '{}'::jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare v_msgs jsonb;
begin
  if public.in_quiet_hours(p_user) then return; end if;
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
  null;
end $$;
revoke all on function public.send_push(uuid, text, text, jsonb) from public, anon, authenticated;

-- Las novedades para todos también respetan el descanso.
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
           and not public.in_quiet_hours(k.user_id)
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
