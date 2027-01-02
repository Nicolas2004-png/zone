-- Comentarios y problemas enviados por las personas desde la app ("Reportar un problema").
create table if not exists public.feedback (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles (id) on delete cascade,
  category    text not null check (char_length(category) between 1 and 40),
  message     text not null check (char_length(btrim(message)) between 10 and 1000),
  app_version text check (app_version is null or char_length(app_version) <= 20),
  status      text not null default 'open' check (status in ('open', 'done')),
  created_at  timestamptz not null default now()
);
create index if not exists feedback_status_idx on public.feedback (status, created_at desc);
alter table public.feedback enable row level security;
revoke all on public.feedback from anon, authenticated;

-- Enviar (máximo 5 al día por persona).
create or replace function public.send_feedback(p_category text, p_message text, p_version text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'zone_not_authenticated'; end if;
  if char_length(btrim(coalesce(p_message, ''))) < 10 then raise exception 'zone_feedback_short'; end if;
  if (select count(*) from public.feedback where user_id = uid and created_at > now() - interval '1 day') >= 5 then
    raise exception 'zone_feedback_limit';
  end if;
  insert into public.feedback (user_id, category, message, app_version)
  values (uid, left(btrim(p_category), 40), left(btrim(p_message), 1000), left(p_version, 20));
end $$;

-- Bandeja para administradores.
create or replace function public.admin_feedback()
returns table (id uuid, user_id uuid, username text, display_name text, category text, message text, app_version text, created_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.am_i_admin() then raise exception 'zone_forbidden'; end if;
  return query
  select f.id, f.user_id, p.username, p.display_name, f.category, f.message, f.app_version, f.created_at
    from public.feedback f join public.profiles p on p.id = f.user_id
   where f.status = 'open' order by f.created_at desc limit 100;
end $$;

create or replace function public.admin_resolve_feedback(p_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.am_i_admin() then raise exception 'zone_forbidden'; end if;
  update public.feedback set status = 'done' where id = p_id;
end $$;

revoke all on function public.send_feedback(text, text, text), public.admin_feedback(), public.admin_resolve_feedback(uuid) from public, anon;
grant execute on function public.send_feedback(text, text, text), public.admin_feedback(), public.admin_resolve_feedback(uuid) to authenticated;
