-- =====================================================================
-- ZONE · Migración 016 · Grupos: solo personas con relación de seguimiento
-- Pégala en Supabase → SQL Editor → Run (después de la 015).
-- Se puede ejecutar varias veces sin romper nada.
--
-- Regla: quien crea o administra un grupo solo puede añadir a personas que
-- SIGUE o que LO SIGUEN (y que no estén bloqueadas). Si alguna de las personas
-- elegidas no cumple, no se añade a nadie y la app muestra un aviso.
-- =====================================================================

create or replace function public.can_group_add(p_adder uuid, p_target uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select p_adder <> p_target
     and not public.is_blocked_between(p_adder, p_target)
     and (public.is_following(p_adder, p_target) or public.is_following(p_target, p_adder));
$$;
revoke all on function public.can_group_add(uuid, uuid) from public, anon;
grant execute on function public.can_group_add(uuid, uuid) to authenticated;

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

  -- todo o nada: si alguien no cumple la regla, no se crea el grupo
  foreach v_m in array coalesce(p_members, '{}') loop
    if v_m <> v_uid and not public.can_group_add(v_uid, v_m) then
      raise exception 'zone_group_not_connected';
    end if;
  end loop;

  insert into public.conversations (type, name, created_by) values ('group', v_name, v_uid) returning id into v_id;
  insert into public.conversation_participants (conversation_id, user_id, role) values (v_id, v_uid, 'admin');

  foreach v_m in array coalesce(p_members, '{}') loop
    if v_m <> v_uid and exists (select 1 from public.profiles where id = v_m) then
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
    if not exists (select 1 from public.conversation_participants where conversation_id = p_conv and user_id = v_m)
       and not public.can_group_add(v_uid, v_m) then
      raise exception 'zone_group_not_connected';
    end if;
  end loop;

  foreach v_m in array coalesce(p_members, '{}') loop
    if exists (select 1 from public.profiles where id = v_m) then
      insert into public.conversation_participants (conversation_id, user_id)
        values (p_conv, v_m) on conflict do nothing;
    end if;
  end loop;
end $$;

revoke all on function public.create_group(text, uuid[]) from public, anon;
grant execute on function public.create_group(text, uuid[]) to authenticated;
revoke all on function public.add_group_members(uuid, uuid[]) from public, anon;
grant execute on function public.add_group_members(uuid, uuid[]) to authenticated;
