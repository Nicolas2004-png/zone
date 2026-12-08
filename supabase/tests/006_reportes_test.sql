-- =====================================================================
-- ZONE · Prueba automática de reportes
-- Pégala en Supabase → SQL Editor → Run (después de la migración 006).
-- Éxito = un "error" que dice:  PRUEBAS OK (todo revertido)
-- Si dice FALLO: <algo>, mándame ese mensaje.
-- =====================================================================
do $$
declare
  a uuid := gen_random_uuid();   -- reporta
  b uuid := gen_random_uuid();   -- reportado
  c uuid := gen_random_uuid();   -- ajeno
  p_pub uuid;
  p_fol uuid;
  cm uuid;
  conv uuid;
  m uuid;
  msg public.messages;
  r text;
  n bigint;
  i int;
  extra uuid;
  denied boolean;
begin
  insert into auth.users (id, email, raw_user_meta_data) values
    (a, 'zone_test_a@example.invalid', '{"username":"zt_a"}'),
    (b, 'zone_test_b@example.invalid', '{"username":"zt_b"}'),
    (c, 'zone_test_c@example.invalid', '{"username":"zt_c"}');

  -- ===== B publica, comenta y escribe =====
  perform set_config('request.jwt.claims', json_build_object('sub', b::text, 'role', 'authenticated')::text, true);
  set local role authenticated;
  insert into public.posts (user_id, description, media_type, visibility) values (b, 'post malo', 'text', 'public') returning id into p_pub;
  insert into public.posts (user_id, description, media_type, visibility) values (b, 'solo seguidores', 'text', 'followers') returning id into p_fol;
  insert into public.comments (post_id, user_id, content) values (p_pub, b, 'comentario malo') returning id into cm;
  conv := public.start_direct_conversation(a);
  msg := public.send_message(conv, 'mensaje malo');
  m := msg.id;

  -- ===== A reporta =====
  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', a::text, 'role', 'authenticated')::text, true);
  set local role authenticated;
  perform public.create_report('post', p_pub, 'spam', 'es spam');
  perform public.create_report('post', p_pub, 'spam');                 -- repetido: no duplica
  perform public.create_report('comment', cm, 'harassment');
  perform public.create_report('message', m, 'harassment');
  perform public.create_report('user', b, 'impersonation');
  perform public.create_report('conversation', conv, 'other');

  select count(*) into n from public.reports;
  if n <> 5 then raise exception 'FALLO: A debía tener 5 reportes y ve %', n; end if;

  begin perform public.create_report('user', a, 'spam'); r := null;
  exception when others then r := sqlerrm; end;
  if r is distinct from 'zone_self' then raise exception 'FALLO: pude reportarme a mí mismo (%)', r; end if;

  begin perform public.create_report('post', p_fol, 'spam'); r := null;
  exception when others then r := sqlerrm; end;
  if r is distinct from 'zone_not_found' then raise exception 'FALLO: pude reportar un post que no puedo ver (%)', r; end if;

  begin perform public.create_report('user', b, 'inventado'); r := null;
  exception when others then r := sqlerrm; end;
  if r is distinct from 'zone_invalid_reason' then raise exception 'FALLO: aceptó un motivo inválido (%)', r; end if;

  begin perform public.create_report('algo', b, 'spam'); r := null;
  exception when others then r := sqlerrm; end;
  if r is distinct from 'zone_invalid_target' then raise exception 'FALLO: aceptó un tipo inválido (%)', r; end if;

  denied := false;
  begin insert into public.reports (reporter_id, target_type, target_id, reason) values (a, 'user', c, 'spam');
  exception when insufficient_privilege then denied := true; end;
  if not denied then raise exception 'FALLO: pude insertar un reporte directamente'; end if;
  denied := false;
  begin update public.reports set status = 'actioned';
  exception when insufficient_privilege then denied := true; end;
  if not denied then raise exception 'FALLO: pude cambiar el estado de un reporte'; end if;

  -- ===== Datos guardados (como administrador) =====
  reset role;
  select count(*) into n from public.reports
   where reporter_id = a and reported_user_id = b and status = 'pending';
  if n <> 5 then raise exception 'FALLO: los reportes debían apuntar a B y estar pendientes (%)', n; end if;
  select count(*) into n from public.reports where target_type = 'message' and snapshot = 'mensaje malo';
  if n <> 1 then raise exception 'FALLO: no se guardó la copia del mensaje'; end if;

  -- ===== C (ajeno): no ve reportes de otros ni reporta chats ajenos =====
  perform set_config('request.jwt.claims', json_build_object('sub', c::text, 'role', 'authenticated')::text, true);
  set local role authenticated;
  select count(*) into n from public.reports;
  if n <> 0 then raise exception 'FALLO: C ve % reportes ajenos', n; end if;
  begin perform public.create_report('message', m, 'spam'); r := null;
  exception when others then r := sqlerrm; end;
  if r is distinct from 'zone_not_found' then raise exception 'FALLO: un ajeno pudo reportar un mensaje privado (%)', r; end if;

  -- ===== Límite diario: A ya hizo 5; el tope es 20 =====
  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', a::text, 'role', 'authenticated')::text, true);
  r := null;
  for i in 1..20 loop
    reset role;
    extra := gen_random_uuid();
    insert into auth.users (id, email, raw_user_meta_data)
      values (extra, 'zone_extra_' || i || '@example.invalid', json_build_object('username', 'zt_x' || i)::jsonb);
    perform set_config('request.jwt.claims', json_build_object('sub', a::text, 'role', 'authenticated')::text, true);
    set local role authenticated;
    begin perform public.create_report('user', extra, 'spam');
    exception when others then r := sqlerrm; exit; end;
  end loop;
  if r is distinct from 'zone_rate_limited' then raise exception 'FALLO: no se aplicó el límite diario (%)', r; end if;

  -- ===== Visitante sin sesión =====
  reset role;
  set local role anon;
  denied := false;
  begin perform 1 from public.reports limit 1;
  exception when insufficient_privilege then denied := true; end;
  if not denied then raise exception 'FALLO: un visitante pudo leer reports'; end if;

  reset role;
  raise exception 'PRUEBAS OK (todo revertido)';
end;
$$;
