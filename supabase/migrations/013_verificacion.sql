-- =====================================================================
-- ZONE · Migración 013 · Verificación de cuentas (Z azul)
-- Pégala en Supabase → SQL Editor → Run (después de la 012). Se puede ejecutar varias veces.
--
-- Cómo funciona:
--   * Una persona envía una solicitud con categoría, enlaces oficiales y motivo (función request_verification).
--   * Las solicitudes NO se pueden crear ni editar directamente: solo con esa función, que valida todo.
--   * Solo la persona administradora (tú, desde el SQL Editor) aprueba o rechaza con review_verification().
--     Ninguna cuenta de la app puede llamar a esa función.
--   * Al resolver, la persona recibe una notificación ("verified" / "verification_rejected").
--   * is_verified en profiles sigue sin poder editarse desde la app.
--   * Una solicitud pendiente por persona; si te rechazan, se puede volver a pedir tras 30 días.
-- =====================================================================

create table if not exists public.verification_requests (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles (id) on delete cascade,
  category    text not null check (category in ('creator', 'actor', 'artist', 'athlete', 'journalist', 'other')),
  links       text[] not null check (cardinality(links) between 1 and 5),
  reason      text not null check (char_length(btrim(reason)) between 10 and 500),
  status      text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  review_note text check (review_note is null or char_length(review_note) <= 300),
  created_at  timestamptz not null default now(),
  reviewed_at timestamptz
);
create unique index if not exists verification_one_pending_idx on public.verification_requests (user_id) where status = 'pending';
create index if not exists verification_user_idx   on public.verification_requests (user_id, created_at desc);
create index if not exists verification_status_idx on public.verification_requests (status, created_at);

alter table public.verification_requests enable row level security;
revoke all on public.verification_requests from anon, authenticated;
grant select on public.verification_requests to authenticated;
drop policy if exists verification_select_own on public.verification_requests;
create policy verification_select_own on public.verification_requests
  for select to authenticated using (user_id = (select auth.uid()));

-- ---------- Notificaciones del sistema (sin remitente) ----------
alter table public.notifications alter column sender_id drop not null;
alter table public.notifications drop constraint if exists notifications_type_check;
alter table public.notifications add constraint notifications_type_check
  check (type in ('follow', 'follow_request', 'like', 'comment', 'message', 'mention', 'verified', 'verification_rejected'));
do $$
declare c record;
begin
  for c in select conname from pg_constraint
            where conrelid = 'public.notifications'::regclass and contype = 'c'
              and pg_get_constraintdef(oid) like '%recipient_id <> sender_id%'
  loop
    execute format('alter table public.notifications drop constraint %I', c.conname);
  end loop;
end $$;
alter table public.notifications drop constraint if exists notifications_sender_check;
alter table public.notifications add constraint notifications_sender_check check (
  (type in ('verified', 'verification_rejected') and sender_id is null)
  or (type not in ('verified', 'verification_rejected') and sender_id is not null and recipient_id <> sender_id)
);

-- ---------- Pedir verificación ----------
create or replace function public.request_verification(p_category text, p_links text[], p_reason text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_links text[];
  l text;
  l2 text;
  v_last timestamptz;
begin
  if v_uid is null then raise exception 'zone_not_authenticated'; end if;
  if p_category is null or p_category not in ('creator', 'actor', 'artist', 'athlete', 'journalist', 'other') then
    raise exception 'zone_invalid_category';
  end if;
  if exists (select 1 from public.profiles where id = v_uid and is_verified) then raise exception 'zone_already_verified'; end if;
  if exists (select 1 from public.verification_requests where user_id = v_uid and status = 'pending') then
    raise exception 'zone_verification_pending';
  end if;
  select max(reviewed_at) into v_last from public.verification_requests where user_id = v_uid and status = 'rejected';
  if v_last is not null and v_last > now() - interval '30 days' then raise exception 'zone_verification_cooldown'; end if;

  v_links := '{}';
  foreach l in array coalesce(p_links, '{}') loop
    l2 := btrim(l);
    if l2 = '' then continue; end if;
    if l2 !~* '^https://[^\s/]+\.[^\s/]+[^\s]*$' or char_length(l2) > 300 then raise exception 'zone_invalid_link'; end if;
    if not (l2 = any (v_links)) then v_links := v_links || l2; end if;
  end loop;
  if cardinality(v_links) < 1 or cardinality(v_links) > 5 then raise exception 'zone_invalid_link'; end if;
  if p_reason is null or char_length(btrim(p_reason)) < 10 or char_length(btrim(p_reason)) > 500 then
    raise exception 'zone_invalid_reason_text';
  end if;

  insert into public.verification_requests (user_id, category, links, reason)
  values (v_uid, p_category, v_links, btrim(p_reason));
end $$;
revoke all on function public.request_verification(text, text[], text) from public, anon;
grant execute on function public.request_verification(text, text[], text) to authenticated;

-- ---------- Aprobar o rechazar (SOLO la persona administradora, desde el SQL Editor) ----------
create or replace function public.review_verification(p_request uuid, p_approve boolean, p_note text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare r public.verification_requests;
begin
  select * into r from public.verification_requests where id = p_request and status = 'pending' for update;
  if not found then raise exception 'zone_request_not_found_or_resolved'; end if;

  update public.verification_requests
     set status = case when p_approve then 'approved' else 'rejected' end,
         review_note = nullif(btrim(coalesce(p_note, '')), ''),
         reviewed_at = now()
   where id = r.id;

  if p_approve then
    update public.profiles set is_verified = true where id = r.user_id;
  end if;

  insert into public.notifications (recipient_id, sender_id, type, reference_id)
  values (r.user_id, null, case when p_approve then 'verified' else 'verification_rejected' end, r.id);
end $$;
revoke all on function public.review_verification(uuid, boolean, text) from public, anon, authenticated;
