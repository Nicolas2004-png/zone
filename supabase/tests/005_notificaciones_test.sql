-- =====================================================================
-- ZONE · Prueba automática de notificaciones
-- Pégala en Supabase → SQL Editor → Run (después de la migración 005).
-- Crea usuarios falsos, prueba las reglas y SIEMPRE se deshace sola.
-- Éxito = un "error" que dice:  PRUEBAS OK (todo revertido)
-- Si dice FALLO: <algo>, mándame ese mensaje.
-- =====================================================================
do $$
declare
  a uuid := gen_random_uuid();   -- recibe avisos
  b uuid := gen_random_uuid();   -- actúa
  c uuid := gen_random_uuid();   -- cuenta privada
  p uuid;
  conv uuid;
  nid uuid;
  n bigint;
  denied boolean;
begin
  insert into auth.users (id, email, raw_user_meta_data) values
    (a, 'zone_test_a@example.invalid', '{"username":"zt_a"}'),
    (b, 'zone_test_b@example.invalid', '{"username":"zt_b"}'),
    (c, 'zone_test_c@example.invalid', '{"username":"zt_c"}');
  update public.profiles set is_private = true where id = c;

  -- ===== B interactúa con A =====
  perform set_config('request.jwt.claims', json_build_object('sub', a::text, 'role', 'authenticated')::text, true);
  set local role authenticated;
  insert into public.posts (user_id, description, media_type) values (a, 'hola', 'text') returning id into p;

  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', b::text, 'role', 'authenticated')::text, true);
  set local role authenticated;
  perform public.follow_user(a);
  insert into public.post_likes (post_id, user_id) values (p, b);
  insert into public.comments (post_id, user_id, content) values (p, b, 'bonito');
  conv := public.start_direct_conversation(a);
  perform public.send_message(conv, 'uno');
  perform public.send_message(conv, 'dos');          -- no debe duplicar el aviso
  perform public.follow_user(c);                      -- solicitud a cuenta privada

  -- B no ve avisos ajenos ni los suyos de otros
  select count(*) into n from public.notifications;
  if n <> 0 then raise exception 'FALLO: B ve % avisos que no son suyos', n; end if;

  -- ===== A revisa =====
  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', a::text, 'role', 'authenticated')::text, true);
  set local role authenticated;
  select count(*) into n from public.notifications;
  if n <> 4 then raise exception 'FALLO: A debía tener 4 avisos (seguidor, like, comentario, mensaje) y tiene %', n; end if;
  select count(*) into n from public.notifications where type = 'message';
  if n <> 1 then raise exception 'FALLO: los mensajes seguidos debían dar 1 aviso y dan %', n; end if;

  -- no se pueden crear avisos desde la app
  denied := false;
  begin insert into public.notifications (recipient_id, sender_id, type) values (a, b, 'follow');
  exception when insufficient_privilege then denied := true; end;
  if not denied then raise exception 'FALLO: pude crear un aviso desde la app'; end if;
  denied := false;
  begin perform public.create_notification(a, b, 'like', null);
  exception when insufficient_privilege then denied := true; end;
  if not denied then raise exception 'FALLO: pude llamar a create_notification'; end if;

  -- solo se puede cambiar is_read
  select id into nid from public.notifications where type = 'like';
  denied := false;
  begin update public.notifications set type = 'follow' where id = nid;
  exception when insufficient_privilege then denied := true; end;
  if not denied then raise exception 'FALLO: pude modificar el contenido de un aviso'; end if;
  update public.notifications set is_read = true where id = nid;

  -- leer la conversación marca su aviso como leído
  perform public.mark_conversation_read(conv);
  select count(*) into n from public.notifications where type = 'message' and not is_read;
  if n <> 0 then raise exception 'FALLO: el aviso de mensaje debía quedar leído'; end if;

  -- un mensaje nuevo después de leer genera aviso nuevo
  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', b::text, 'role', 'authenticated')::text, true);
  set local role authenticated;
  perform public.send_message(conv, 'tres');
  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', a::text, 'role', 'authenticated')::text, true);
  set local role authenticated;
  select count(*) into n from public.notifications where type = 'message' and not is_read;
  if n <> 1 then raise exception 'FALLO: debía haber 1 aviso de mensaje nuevo y hay %', n; end if;

  -- B quita su like → desaparece el aviso
  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', b::text, 'role', 'authenticated')::text, true);
  set local role authenticated;
  delete from public.post_likes where post_id = p and user_id = b;
  reset role;
  select count(*) into n from public.notifications where type = 'like';
  if n <> 0 then raise exception 'FALLO: al quitar el like el aviso debía desaparecer'; end if;

  -- ===== C (privada) recibe la solicitud; al aceptar, desaparece =====
  select count(*) into n from public.notifications where recipient_id = c and type = 'follow_request';
  if n <> 1 then raise exception 'FALLO: C debía tener 1 solicitud y tiene %', n; end if;
  perform set_config('request.jwt.claims', json_build_object('sub', c::text, 'role', 'authenticated')::text, true);
  set local role authenticated;
  perform public.respond_follow_request(b, true);
  reset role;
  select count(*) into n from public.notifications where recipient_id = c and type = 'follow_request';
  if n <> 0 then raise exception 'FALLO: la solicitud respondida debía desaparecer'; end if;
  select count(*) into n from public.notifications where recipient_id = c and type = 'follow';
  if n <> 1 then raise exception 'FALLO: al aceptar, C debía recibir aviso de seguidor y tiene %', n; end if;

  -- ===== Ajustes: pausar y bloquear =====
  update public.user_settings set notify_comments = false where user_id = a;
  perform set_config('request.jwt.claims', json_build_object('sub', b::text, 'role', 'authenticated')::text, true);
  set local role authenticated;
  insert into public.comments (post_id, user_id, content) values (p, b, 'otro');
  reset role;
  select count(*) into n from public.notifications where recipient_id = a and type = 'comment';
  if n <> 1 then raise exception 'FALLO: con comentarios desactivados no debía llegar otro aviso (hay %)', n; end if;

  update public.user_settings set notify_paused = true where user_id = a;
  perform set_config('request.jwt.claims', json_build_object('sub', b::text, 'role', 'authenticated')::text, true);
  set local role authenticated;
  insert into public.post_likes (post_id, user_id) values (p, b);
  reset role;
  select count(*) into n from public.notifications where recipient_id = a and type = 'like';
  if n <> 0 then raise exception 'FALLO: con notificaciones pausadas llegó un aviso'; end if;

  update public.user_settings set notify_paused = false where user_id = a;
  delete from public.post_likes where post_id = p and user_id = b;
  perform set_config('request.jwt.claims', json_build_object('sub', a::text, 'role', 'authenticated')::text, true);
  set local role authenticated;
  perform public.block_user(b);
  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', b::text, 'role', 'authenticated')::text, true);
  set local role authenticated;
  begin insert into public.post_likes (post_id, user_id) values (p, b); exception when others then null; end;
  reset role;
  select count(*) into n from public.notifications where recipient_id = a and type = 'like';
  if n <> 0 then raise exception 'FALLO: alguien bloqueado generó un aviso'; end if;

  -- ===== A borra sus avisos; visitante sin sesión =====
  perform set_config('request.jwt.claims', json_build_object('sub', a::text, 'role', 'authenticated')::text, true);
  set local role authenticated;
  delete from public.notifications;
  select count(*) into n from public.notifications;
  if n <> 0 then raise exception 'FALLO: A no pudo borrar sus avisos'; end if;
  reset role;
  select count(*) into n from public.notifications where recipient_id = c;
  if n = 0 then raise exception 'FALLO: A borró avisos de otra persona'; end if;

  set local role anon;
  denied := false;
  begin perform 1 from public.notifications limit 1;
  exception when insufficient_privilege then denied := true; end;
  if not denied then raise exception 'FALLO: un visitante pudo leer notifications'; end if;

  reset role;
  raise exception 'PRUEBAS OK (todo revertido)';
end;
$$;
