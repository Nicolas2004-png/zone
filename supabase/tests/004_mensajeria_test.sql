-- =====================================================================
-- ZONE · Prueba automática de mensajería (chats directos y grupos)
-- Pégala en Supabase → SQL Editor → Run (después de la migración 004).
-- Crea usuarios falsos, prueba las reglas y SIEMPRE se deshace sola.
-- Éxito = un "error" que dice:  PRUEBAS OK (todo revertido)
-- Si dice FALLO: <algo>, mándame ese mensaje.
-- =====================================================================
do $$
declare
  a uuid := gen_random_uuid();
  b uuid := gen_random_uuid();
  c uuid := gen_random_uuid();   -- solo acepta mensajes de quien lo sigue
  d uuid := gen_random_uuid();   -- no acepta mensajes
  e uuid := gen_random_uuid();   -- será bloqueado por A
  conv_ab uuid;
  conv_ab2 uuid;
  conv_ac uuid;
  grp uuid;
  m1 uuid;
  msg public.messages;
  r text;
  n bigint;
  s text;
  denied boolean;
begin
  insert into auth.users (id, email, raw_user_meta_data) values
    (a, 'zone_test_a@example.invalid', '{"username":"zt_a"}'),
    (b, 'zone_test_b@example.invalid', '{"username":"zt_b"}'),
    (c, 'zone_test_c@example.invalid', '{"username":"zt_c"}'),
    (d, 'zone_test_d@example.invalid', '{"username":"zt_d"}'),
    (e, 'zone_test_e@example.invalid', '{"username":"zt_e"}');
  update public.user_settings set allow_messages_from = 'followers' where user_id = c;
  update public.user_settings set allow_messages_from = 'none' where user_id = d;

  if not exists (select 1 from storage.buckets where id = 'chat' and public = false) then
    raise exception 'FALLO: el bucket chat no existe o es público';
  end if;

  if not exists (select 1 from information_schema.columns
                 where table_schema = 'public' and table_name = 'messages' and column_name = 'created_at'
                   and column_default like '%clock_timestamp%') then
    raise exception 'FALLO: primero ejecuta la migración 004 ACTUALIZADA (Run) y luego esta prueba';
  end if;

  -- ===== Como A =====
  perform set_config('request.jwt.claims', json_build_object('sub', a::text, 'role', 'authenticated')::text, true);
  set local role authenticated;

  conv_ab := public.start_direct_conversation(b);
  conv_ab2 := public.start_direct_conversation(b);
  if conv_ab is distinct from conv_ab2 then raise exception 'FALLO: se duplicó el chat directo'; end if;

  begin perform public.start_direct_conversation(a); r := null;
  exception when others then r := sqlerrm; end;
  if r is distinct from 'zone_invalid_target' then raise exception 'FALLO: pude abrir un chat conmigo mismo (%)', r; end if;

  begin perform public.start_direct_conversation(d); r := null;
  exception when others then r := sqlerrm; end;
  if r is distinct from 'zone_messages_disabled' then raise exception 'FALLO: pude escribir a quien no acepta mensajes (%)', r; end if;

  begin perform public.start_direct_conversation(c); r := null;
  exception when others then r := sqlerrm; end;
  if r is distinct from 'zone_messages_followers_only' then raise exception 'FALLO: pude escribir a quien solo acepta seguidores (%)', r; end if;
  perform public.follow_user(c);
  conv_ac := public.start_direct_conversation(c);   -- ahora sí

  -- escribir directo en las tablas está prohibido
  denied := false;
  begin insert into public.messages (conversation_id, sender_id, content) values (conv_ab, a, 'directo');
  exception when insufficient_privilege then denied := true; end;
  if not denied then raise exception 'FALLO: pude insertar mensajes sin pasar por send_message'; end if;
  denied := false;
  begin insert into public.conversations (type, created_by, direct_key) values ('direct', a, 'x');
  exception when insufficient_privilege then denied := true; end;
  if not denied then raise exception 'FALLO: pude crear conversaciones directamente'; end if;

  msg := public.send_message(conv_ab, 'hola B');
  m1 := msg.id;

  begin perform public.send_message(conv_ab, '   '); r := null;
  exception when others then r := sqlerrm; end;
  if r is null then raise exception 'FALLO: pude enviar un mensaje vacío'; end if;

  begin perform public.send_message(conv_ab, null, 'image', conv_ab::text || '/' || b::text || '/foto.jpg'); r := null;
  exception when others then r := sqlerrm; end;
  if r is distinct from 'zone_invalid_media' then raise exception 'FALLO: pude usar un archivo de otra persona (%)', r; end if;

  perform public.send_message(conv_ab, null, 'image', conv_ab::text || '/' || a::text || '/foto.jpg');

  -- ===== Como B =====
  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', b::text, 'role', 'authenticated')::text, true);
  set local role authenticated;

  select count(*) into n from public.messages where conversation_id = conv_ab;
  if n <> 2 then raise exception 'FALLO: B debía ver 2 mensajes y ve %', n; end if;
  select unread_count into n from public.my_conversations() where id = conv_ab;
  if n <> 2 then raise exception 'FALLO: B debía tener 2 sin leer y tiene % (detalle: %)', n,
      (select string_agg(m.created_at::text || ' vs leído ' || cp.last_read_at::text, ' | ')
         from public.messages m, public.conversation_participants cp
        where m.conversation_id = conv_ab and cp.conversation_id = conv_ab and cp.user_id = b); end if;
  select other_username into s from public.my_conversations() where id = conv_ab;
  if s <> 'zt_a' then raise exception 'FALLO: la bandeja de B debía mostrar a zt_a y muestra %', s; end if;

  perform public.mark_conversation_read(conv_ab);
  select unread_count into n from public.my_conversations() where id = conv_ab;
  if n <> 0 then raise exception 'FALLO: tras marcar leído debían quedar 0 y quedan %', n; end if;

  -- B no puede borrar el mensaje de A
  perform public.delete_message(m1);
  select count(*) into n from public.messages where id = m1 and deleted_at is null;
  if n <> 1 then raise exception 'FALLO: B pudo borrar un mensaje de A'; end if;

  -- B no ve el chat A–C
  select count(*) into n from public.conversations where id = conv_ac;
  if n <> 0 then raise exception 'FALLO: B ve una conversación ajena'; end if;

  -- ===== Como E (ajeno) =====
  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', e::text, 'role', 'authenticated')::text, true);
  set local role authenticated;
  select count(*) into n from public.messages;
  if n <> 0 then raise exception 'FALLO: un ajeno ve % mensajes', n; end if;
  select count(*) into n from public.conversation_participants;
  if n <> 0 then raise exception 'FALLO: un ajeno ve participantes'; end if;
  begin perform public.send_message(conv_ab, 'intruso'); r := null;
  exception when others then r := sqlerrm; end;
  if r is distinct from 'zone_forbidden' then raise exception 'FALLO: un ajeno pudo escribir (%)', r; end if;

  -- ===== Como A: borrar propio, grupos =====
  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', a::text, 'role', 'authenticated')::text, true);
  set local role authenticated;

  perform public.delete_message(m1);
  select count(*) into n from public.messages where id = m1 and deleted_at is not null and content is null;
  if n <> 1 then raise exception 'FALLO: A no pudo borrar su propio mensaje'; end if;

  grp := public.create_group('Grupo de prueba', array[b, c, e]);
  select count(*) into n from public.conversation_participants where conversation_id = grp;
  if n <> 4 then raise exception 'FALLO: el grupo debía tener 4 miembros y tiene %', n; end if;
  perform public.send_message(grp, 'hola grupo');

  -- ===== Como B (miembro, no admin) =====
  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', b::text, 'role', 'authenticated')::text, true);
  set local role authenticated;
  begin perform public.add_group_members(grp, array[d]); r := null;
  exception when others then r := sqlerrm; end;
  if r is distinct from 'zone_forbidden' then raise exception 'FALLO: un miembro pudo añadir gente (%)', r; end if;
  begin perform public.remove_group_member(grp, c); r := null;
  exception when others then r := sqlerrm; end;
  if r is distinct from 'zone_forbidden' then raise exception 'FALLO: un miembro pudo expulsar (%)', r; end if;
  begin perform public.rename_group(grp, 'hackeado'); r := null;
  exception when others then r := sqlerrm; end;
  if r is distinct from 'zone_forbidden' then raise exception 'FALLO: un miembro pudo renombrar (%)', r; end if;
  -- silenciar su propio chat sí puede, y no puede tocar otras columnas
  update public.conversation_participants set muted = true where conversation_id = grp and user_id = b;
  denied := false;
  begin update public.conversation_participants set role = 'admin' where conversation_id = grp and user_id = b;
  exception when insufficient_privilege then denied := true; end;
  if not denied then raise exception 'FALLO: pude ascenderme a admin'; end if;

  -- ===== Como A: administrar =====
  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', a::text, 'role', 'authenticated')::text, true);
  set local role authenticated;
  perform public.rename_group(grp, 'Nuevo nombre');
  perform public.remove_group_member(grp, e);
  select count(*) into n from public.conversation_participants where conversation_id = grp;
  if n <> 3 then raise exception 'FALLO: tras expulsar debían quedar 3 y quedan %', n; end if;
  perform public.leave_conversation(grp);   -- A (único admin) se va

  reset role;
  select count(*) into n from public.conversation_participants where conversation_id = grp and role = 'admin';
  if n <> 1 then raise exception 'FALLO: debía quedar 1 admin nuevo y hay %', n; end if;

  -- ===== Bloqueos: A bloquea a C y a E =====
  perform set_config('request.jwt.claims', json_build_object('sub', a::text, 'role', 'authenticated')::text, true);
  set local role authenticated;
  perform public.block_user(c);
  begin perform public.send_message(conv_ac, 'tras bloquear'); r := null;
  exception when others then r := sqlerrm; end;
  if r is distinct from 'zone_blocked' then raise exception 'FALLO: pude escribir a alguien que bloqueé (%)', r; end if;

  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', c::text, 'role', 'authenticated')::text, true);
  set local role authenticated;
  begin perform public.send_message(conv_ac, 'desde el bloqueado'); r := null;
  exception when others then r := sqlerrm; end;
  if r is distinct from 'zone_blocked' then raise exception 'FALLO: el bloqueado pudo escribir (%)', r; end if;

  -- ===== Visitante sin sesión =====
  reset role;
  set local role anon;
  denied := false;
  begin perform 1 from public.messages limit 1;
  exception when insufficient_privilege then denied := true; end;
  if not denied then raise exception 'FALLO: un visitante pudo leer messages'; end if;

  reset role;
  raise exception 'PRUEBAS OK (todo revertido)';
end;
$$;
