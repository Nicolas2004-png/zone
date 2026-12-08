-- =====================================================================
-- ZONE · Migración 006 · Reportes y moderación
-- Pégala en Supabase → SQL Editor → Run (después de la 005).
-- Se puede ejecutar varias veces sin romper nada.
--
-- Cualquiera puede reportar un usuario, publicación, comentario, mensaje
-- o conversación, pero SOLO a través de la función create_report, que:
--  * comprueba que lo reportado existe y que tú puedes verlo,
--  * impide reportarte a ti mismo y reportar dos veces lo mismo,
--  * limita a 20 reportes por día (anti-abuso),
--  * guarda una copia del texto (el autor podría borrarlo después).
-- El reportante solo ve SUS reportes. Los revisa el equipo desde el panel
-- de Supabase (Table Editor → reports); la app nunca los lee de otros.
-- =====================================================================

create table if not exists public.reports (
  id               uuid primary key default gen_random_uuid(),
  reporter_id      uuid not null references public.profiles (id) on delete cascade,
  target_type      text not null check (target_type in ('user', 'post', 'comment', 'message', 'conversation')),
  target_id        uuid not null,
  reported_user_id uuid references public.profiles (id) on delete set null,
  reason           text not null check (reason in
                   ('spam', 'harassment', 'hate', 'violence', 'nudity', 'self_harm', 'scam', 'impersonation', 'other')),
  details          text check (details is null or char_length(details) <= 500),
  snapshot         text check (snapshot is null or char_length(snapshot) <= 1000),
  status           text not null default 'pending' check (status in ('pending', 'reviewed', 'actioned')),
  created_at       timestamptz not null default clock_timestamp(),
  reviewed_at      timestamptz,
  unique (reporter_id, target_type, target_id)        -- no se puede reportar dos veces lo mismo
);
create index if not exists reports_status_idx   on public.reports (status, created_at desc);
create index if not exists reports_reporter_idx on public.reports (reporter_id, created_at desc);
create index if not exists reports_reported_idx on public.reports (reported_user_id);

create or replace function public.create_report(
  p_type text, p_target uuid, p_reason text, p_details text default null
) returns void language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_owner uuid;
  v_snap text;
  v_found boolean := false;
  v_today int;
begin
  if v_uid is null then raise exception 'zone_not_authenticated'; end if;
  if p_reason not in ('spam', 'harassment', 'hate', 'violence', 'nudity', 'self_harm', 'scam', 'impersonation', 'other') then
    raise exception 'zone_invalid_reason';
  end if;

  select count(*) into v_today from public.reports
   where reporter_id = v_uid and created_at > now() - interval '24 hours';
  if v_today >= 20 then raise exception 'zone_rate_limited'; end if;

  if p_type = 'user' then
    select id into v_owner from public.profiles where id = p_target;
    v_found := found;
  elsif p_type = 'post' then
    select po.user_id, left(po.description, 1000) into v_owner, v_snap
      from public.posts po
     where po.id = p_target and public.can_view_post(v_uid, po.user_id, po.visibility);
    v_found := found;
  elsif p_type = 'comment' then
    select c.user_id, left(c.content, 1000) into v_owner, v_snap
      from public.comments c join public.posts po on po.id = c.post_id
     where c.id = p_target and public.can_view_post(v_uid, po.user_id, po.visibility);
    v_found := found;
  elsif p_type = 'message' then
    select m.sender_id, left(m.content, 1000) into v_owner, v_snap
      from public.messages m
     where m.id = p_target and m.deleted_at is null and public.is_conversation_member(m.conversation_id, v_uid);
    v_found := found;
  elsif p_type = 'conversation' then
    select c.created_by into v_owner from public.conversations c
     where c.id = p_target and public.is_conversation_member(c.id, v_uid);
    v_found := found;
  else
    raise exception 'zone_invalid_target';
  end if;

  if not v_found then raise exception 'zone_not_found'; end if;
  if p_type <> 'conversation' and v_owner = v_uid then raise exception 'zone_self'; end if;

  insert into public.reports (reporter_id, target_type, target_id, reported_user_id, reason, details, snapshot)
  values (v_uid, p_type, p_target, v_owner, p_reason, nullif(btrim(coalesce(p_details, '')), ''), v_snap)
  on conflict (reporter_id, target_type, target_id) do nothing;
end $$;

revoke all on function public.create_report(text, uuid, text, text) from public, anon;
grant execute on function public.create_report(text, uuid, text, text) to authenticated;

alter table public.reports enable row level security;
revoke all on public.reports from anon, authenticated;
grant select on public.reports to authenticated;

drop policy if exists reports_select_own on public.reports;
create policy reports_select_own on public.reports
  for select to authenticated using (reporter_id = (select auth.uid()));
