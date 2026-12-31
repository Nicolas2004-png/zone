-- Asistente de IA: límite diario por persona (para no agotar el plan gratuito del proveedor).
create table if not exists public.ai_usage (
  user_id uuid not null references public.profiles (id) on delete cascade,
  day     date not null default (now() at time zone 'utc')::date,
  count   integer not null default 0 check (count >= 0),
  primary key (user_id, day)
);
alter table public.ai_usage enable row level security;
revoke all on public.ai_usage from anon, authenticated;

-- Toma una consulta del cupo de hoy. Devuelve cuántas quedan; si ya no hay, falla con 'zone_ai_limit'.
create or replace function public.ai_take_quota(p_limit integer default 15)
returns integer language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  used integer;
begin
  if uid is null then raise exception 'zone_not_authenticated'; end if;
  insert into public.ai_usage (user_id, day, count) values (uid, (now() at time zone 'utc')::date, 1)
  on conflict (user_id, day) do update set count = public.ai_usage.count + 1
    where public.ai_usage.count < least(greatest(p_limit, 1), 100)
  returning count into used;
  if used is null then raise exception 'zone_ai_limit'; end if;
  return least(greatest(p_limit, 1), 100) - used;
end $$;

-- Devuelve una consulta si el proveedor falló (para no cobrarle a la persona un error ajeno).
create or replace function public.ai_refund_quota()
returns void language sql security definer set search_path = '' as $$
  update public.ai_usage set count = greatest(count - 1, 0)
   where user_id = auth.uid() and day = (now() at time zone 'utc')::date;
$$;

-- Cuántas consultas le quedan hoy.
create or replace function public.ai_remaining(p_limit integer default 15)
returns integer language sql stable security definer set search_path = '' as $$
  select greatest(least(greatest(p_limit, 1), 100) - coalesce(
    (select count from public.ai_usage where user_id = auth.uid() and day = (now() at time zone 'utc')::date), 0), 0);
$$;

revoke all on function public.ai_take_quota(integer), public.ai_refund_quota(), public.ai_remaining(integer) from public, anon;
grant execute on function public.ai_take_quota(integer), public.ai_refund_quota(), public.ai_remaining(integer) to authenticated;
