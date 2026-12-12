-- =====================================================================
-- ZONE · Prueba de presencia y confirmación de lectura (después de la migración 011).
-- Éxito = un "error" que dice:  PRUEBAS OK (todo revertido)
-- =====================================================================
do $$
declare
  a uuid := gen_random_uuid();
  b uuid := gen_random_uuid();
  conv uuid;
  m1 public.messages;
  r text;
  v_online boolean;
  v_seen timestamptz;
  v_receipt timestamptz;
  v_read timestamptz;
begin
  insert into auth.users (id, email, raw_user_meta_data) values
    (a, 'zone_test_a@example.invalid', '{"username":"zt_a"}'),
    (b, 'zone_test_b@example.invalid', '{"username":"zt_b"}');

  -- ===== Presencia =====
  perform set_config('request.jwt.claims', json_build_object('sub', a::text, 'role', 'authenticated')::text, true);
  set local role authenticated;
  perform public.set_presence(true);
  reset role;
  select is_online, last_seen into v_online, v_seen from public.profiles where id = a;
  if not v_online or v_seen is null then raise exception 'FALLO: set_presence(true) no marcó en línea'; end if;

  -- No se puede escribir is_online directamente
  set local role authenticated;
  begin update public.profiles set is_online = true where id = a; r := null;
  exception when insufficient_privilege then r := 'denegado'; end;
  if r is distinct from 'denegado' then raise exception 'FALLO: pude escribir is_online directamente'; end if;
  reset role;

  -- Apagar "mostrar en línea" borra la presencia y la bloquea
  update public.user_settings set show_online_status = false where user_id = a;
  select is_online, last_seen into v_online, v_seen from public.profiles where id = a;
  if v_online or v_seen is not null then raise exception 'FALLO: al apagar el estado en línea no se borró la presencia'; end if;
  set local role authenticated;
  perform public.set_presence(true);
  reset role;
  select is_online, last_seen into v_online, v_seen from public.profiles where id = a;
  if v_online or v_seen is not null then raise exception 'FALLO: set_presence publicó presencia con el ajuste apagado'; end if;

  -- ===== Confirmación de lectura =====
  perform set_config('request.jwt.claims', json_build_object('sub', a::text, 'role', 'authenticated')::text, true);
  set local role authenticated;
  conv := public.start_direct_conversation(b);
  m1 := public.send_message(conv, 'hola');

  -- B apaga las confirmaciones y lee
  reset role;
  update public.user_settings set read_receipts = false where user_id = b;
  select receipt_at into v_receipt from public.conversation_participants where conversation_id = conv and user_id = b;
  perform set_config('request.jwt.claims', json_build_object('sub', b::text, 'role', 'authenticated')::text, true);
  set local role authenticated;
  perform public.mark_conversation_read(conv);
  reset role;
  select receipt_at, last_read_at into v_receipt, v_read from public.conversation_participants where conversation_id = conv and user_id = b;
  if v_read < m1.created_at then raise exception 'FALLO: mi contador de leídos no avanzó'; end if;
  if v_receipt >= m1.created_at then raise exception 'FALLO: se publicó la lectura con las confirmaciones apagadas'; end if;

  -- Al reactivarlas se pone al día
  update public.user_settings set read_receipts = true where user_id = b;
  select receipt_at into v_receipt from public.conversation_participants where conversation_id = conv and user_id = b;
  if v_receipt < m1.created_at then raise exception 'FALLO: al reactivar las confirmaciones no se puso al día'; end if;

  raise exception 'PRUEBAS OK (todo revertido)';
end;
$$;
