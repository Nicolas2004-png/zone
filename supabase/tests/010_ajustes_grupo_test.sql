-- =====================================================================
-- ZONE · Prueba de ajustes de grupo (después de la migración 010).
-- Éxito = un "error" que dice:  PRUEBAS OK (todo revertido)
-- =====================================================================
do $$
declare
  a uuid := gen_random_uuid();
  b uuid := gen_random_uuid();
  c uuid := gen_random_uuid();
  grp uuid;
  r text;
  n bigint;
  m boolean;
begin
  insert into auth.users (id, email, raw_user_meta_data) values
    (a, 'zone_test_a@example.invalid', '{"username":"zt_a"}'),
    (b, 'zone_test_b@example.invalid', '{"username":"zt_b"}'),
    (c, 'zone_test_c@example.invalid', '{"username":"zt_c"}');

  perform set_config('request.jwt.claims', json_build_object('sub', a::text, 'role', 'authenticated')::text, true);
  set local role authenticated;
  grp := public.create_group('Grupo prueba', array[b, c]);

  -- Un miembro no puede dar admin
  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', b::text, 'role', 'authenticated')::text, true);
  set local role authenticated;
  begin perform public.set_group_admin(grp, c, true); r := null;
  exception when others then r := sqlerrm; end;
  if r is distinct from 'zone_forbidden' then raise exception 'FALLO: un miembro pudo dar admin (%)', r; end if;

  -- Silenciar el chat (solo el propio)
  update public.conversation_participants set muted = true where conversation_id = grp and user_id = b;
  update public.conversation_participants set muted = true where conversation_id = grp and user_id = c;
  reset role;
  select muted into m from public.conversation_participants where conversation_id = grp and user_id = c;
  if m then raise exception 'FALLO: pude silenciar el chat de otra persona'; end if;
  select muted into m from public.conversation_participants where conversation_id = grp and user_id = b;
  if not m then raise exception 'FALLO: no se pudo silenciar mi propio chat'; end if;

  -- A da admin a B
  perform set_config('request.jwt.claims', json_build_object('sub', a::text, 'role', 'authenticated')::text, true);
  set local role authenticated;
  perform public.set_group_admin(grp, b, true);
  begin perform public.remove_group_member(grp, b); r := null;
  exception when others then r := sqlerrm; end;
  if r is distinct from 'zone_target_is_admin' then raise exception 'FALLO: pude expulsar a un admin (%)', r; end if;

  -- Quitar admin y luego expulsar
  perform public.set_group_admin(grp, b, false);
  perform public.remove_group_member(grp, b);
  reset role;
  select count(*) into n from public.conversation_participants where conversation_id = grp;
  if n <> 2 then raise exception 'FALLO: debían quedar 2 miembros y hay %', n; end if;

  raise exception 'PRUEBAS OK (todo revertido)';
end;
$$;
