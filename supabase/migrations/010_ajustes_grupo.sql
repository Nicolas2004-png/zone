-- =====================================================================
-- ZONE · Migración 010 · Ajustes de grupo
--  * set_group_admin: un admin puede dar o quitar el rol de admin a otro miembro.
--  * remove_group_member (reemplaza la de 004): un admin ya no puede expulsar a otro admin
--    (primero hay que quitarle el rol), para evitar expulsiones entre admins.
-- Ejecútala en Supabase → SQL Editor → Run. Se puede repetir sin problema.
-- =====================================================================
create or replace function public.set_group_admin(p_conv uuid, p_user uuid, p_admin boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'zone_not_authenticated'; end if;
  if p_user = v_uid then raise exception 'zone_invalid_target'; end if;
  if not exists (select 1 from public.conversation_participants cp
                 join public.conversations c on c.id = cp.conversation_id
                 where cp.conversation_id = p_conv and cp.user_id = v_uid
                   and cp.role = 'admin' and c.type = 'group') then
    raise exception 'zone_forbidden';
  end if;
  if not public.is_conversation_member(p_conv, p_user) then raise exception 'zone_user_not_found'; end if;
  update public.conversation_participants
     set role = case when p_admin then 'admin' else 'member' end
   where conversation_id = p_conv and user_id = p_user;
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
  if exists (select 1 from public.conversation_participants
             where conversation_id = p_conv and user_id = p_user and role = 'admin') then
    raise exception 'zone_target_is_admin';
  end if;
  delete from public.conversation_participants where conversation_id = p_conv and user_id = p_user;
end $$;

revoke all on function public.set_group_admin(uuid, uuid, boolean) from public, anon;
revoke all on function public.remove_group_member(uuid, uuid)      from public, anon;
grant execute on function public.set_group_admin(uuid, uuid, boolean) to authenticated;
grant execute on function public.remove_group_member(uuid, uuid)      to authenticated;
