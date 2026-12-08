-- =====================================================================
-- ZONE · Migración 007 · Eliminar cuenta
-- Pégala en Supabase → SQL Editor → Run (después de la 006).
-- Se puede ejecutar varias veces sin romper nada.
--
-- delete_my_account() borra la cuenta de quien la llama (y SOLO la suya):
-- perfil, publicaciones, comentarios, likes, guardados, seguimientos,
-- avisos, reportes que hizo, mensajes y ajustes se eliminan en cascada.
-- Antes cuida a los demás:
--  * los grupos que creaste siguen existiendo para el resto (otro miembro pasa a ser el creador),
--  * si eras el único admin de un grupo, otro miembro pasa a admin,
--  * los grupos que quedan vacíos se eliminan.
-- Los chats directos contigo se eliminan completos.
-- Los ARCHIVOS (fotos, videos) los borra la app con la API de Storage justo antes de llamar aquí.
-- =====================================================================
create or replace function public.delete_my_account()
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  r record;
begin
  if v_uid is null then raise exception 'zone_not_authenticated'; end if;

  -- Los grupos que creaste no deben desaparecer para los demás
  update public.conversations c
     set created_by = (select cp.user_id from public.conversation_participants cp
                        where cp.conversation_id = c.id and cp.user_id <> v_uid
                        order by cp.joined_at limit 1)
   where c.type = 'group' and c.created_by = v_uid
     and exists (select 1 from public.conversation_participants cp
                  where cp.conversation_id = c.id and cp.user_id <> v_uid);

  -- Salir de cada grupo (reasigna admin o elimina el grupo si queda vacío)
  for r in
    select cp.conversation_id from public.conversation_participants cp
      join public.conversations c on c.id = cp.conversation_id
     where cp.user_id = v_uid and c.type = 'group'
  loop
    perform public.leave_conversation(r.conversation_id);
  end loop;

  -- Todo lo demás se borra en cascada desde auth.users
  delete from auth.users where id = v_uid;
end $$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
