-- =====================================================================
-- ZONE · Prueba de grupos con seguimiento (después de la migración 016).
-- Éxito = un "error" que dice:  PRUEBAS OK (todo revertido)
-- =====================================================================
do $$
declare
  a uuid := gen_random_uuid();
  b uuid := gen_random_uuid();
  c uuid := gen_random_uuid();
  g uuid;
  r text;
begin
  insert into auth.users (id, email, raw_user_meta_data) values
    (a, 'zone_test_a@example.invalid', '{"username":"zt_a"}'),
    (b, 'zone_test_b@example.invalid', '{"username":"zt_b"}'),
    (c, 'zone_test_c@example.invalid', '{"username":"zt_c"}');

  perform set_config('request.jwt.claims', json_build_object('sub', a::text, 'role', 'authenticated')::text, true);
  set local role authenticated;

  -- 1) Sin relación de seguimiento: no se puede crear el grupo
  begin perform public.create_group('Amigos', array[b]); r := null;
  exception when others then r := sqlerrm; end;
  if r is distinct from 'zone_group_not_connected' then raise exception 'FALLO: creó un grupo con alguien sin relación (%)', r; end if;

  -- 2) Si B me sigue, sí
  reset role;
  insert into public.follows (follower_id, following_id) values (b, a);
  set local role authenticated;
  g := public.create_group('Amigos', array[b]);
  if g is null then raise exception 'FALLO: no creó el grupo con un seguidor'; end if;

  -- 3) Añadir a C (sin relación) falla y no añade a nadie
  begin perform public.add_group_members(g, array[c]); r := null;
  exception when others then r := sqlerrm; end;
  if r is distinct from 'zone_group_not_connected' then raise exception 'FALLO: añadió a alguien sin relación (%)', r; end if;

  -- 4) Si yo sigo a C, sí (a quien yo sigo)
  reset role;
  insert into public.follows (follower_id, following_id) values (a, c);
  set local role authenticated;
  perform public.add_group_members(g, array[c]);
  reset role;
  if (select count(*) from public.conversation_participants where conversation_id = g) <> 3 then
    raise exception 'FALLO: el grupo debía tener 3 personas';
  end if;

  -- 5) Un bloqueo anula la relación
  insert into public.blocks (blocker_id, blocked_id) values (a, b);
  set local role authenticated;
  begin perform public.create_group('Otro', array[b]); r := null;
  exception when others then r := sqlerrm; end;
  if r is distinct from 'zone_group_not_connected' then raise exception 'FALLO: creó un grupo con alguien bloqueado (%)', r; end if;

  raise exception 'PRUEBAS OK (todo revertido)';
end $$;
