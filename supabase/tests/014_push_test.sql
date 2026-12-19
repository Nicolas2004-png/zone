-- =====================================================================
-- ZONE · Prueba de push (después de la migración 014).
-- Éxito = un "error" que dice:  PRUEBAS OK (todo revertido)
-- =====================================================================
do $$
declare
  a uuid := gen_random_uuid();
  b uuid := gen_random_uuid();
  r text;
  n integer;
begin
  insert into auth.users (id, email, raw_user_meta_data) values
    (a, 'zone_test_a@example.invalid', '{"username":"zt_a"}'),
    (b, 'zone_test_b@example.invalid', '{"username":"zt_b"}');

  perform set_config('request.jwt.claims', json_build_object('sub', a::text, 'role', 'authenticated')::text, true);
  set local role authenticated;

  -- 1) Token inválido
  begin perform public.register_push_token('esto-no-es-un-token'); r := null;
  exception when others then r := 'rechazado'; end;
  if r is distinct from 'rechazado' then raise exception 'FALLO: aceptó un token inválido'; end if;

  -- 2) Token válido
  perform public.register_push_token('ExponentPushToken[abcdefghij1234567890]');
  -- (la tabla no se lee directamente: una consulta directa debe estar denegada)
  begin perform count(*) from public.push_tokens; r := null;
  exception when insufficient_privilege then r := 'denegado'; end;
  if r is distinct from 'denegado' then raise exception 'FALLO: pude leer la tabla de tokens directamente'; end if;
  reset role;
  if (select count(*) from public.push_tokens where user_id = a) <> 1 then raise exception 'FALLO: no guardó el token'; end if;
  set local role authenticated;

  -- 3) El mismo celular pasa a otra cuenta
  perform set_config('request.jwt.claims', json_build_object('sub', b::text, 'role', 'authenticated')::text, true);
  perform public.register_push_token('ExponentPushToken[abcdefghij1234567890]');
  reset role;
  select count(*) into n from public.push_tokens where user_id = b;
  if n <> 1 or (select count(*) from public.push_tokens where user_id = a) <> 0 then
    raise exception 'FALLO: el token no se movió a la otra cuenta';
  end if;

  -- 4) Nadie de la app puede enviar avisos ni difundir
  set local role authenticated;
  begin perform public.send_push(a, 'x', 'y'); r := null;
  exception when insufficient_privilege then r := 'denegado'; end;
  if r is distinct from 'denegado' then raise exception 'FALLO: la app pudo ejecutar send_push'; end if;
  begin perform public.broadcast_push('x', 'y'); r := null;
  exception when insufficient_privilege then r := 'denegado'; end;
  if r is distinct from 'denegado' then raise exception 'FALLO: la app pudo ejecutar broadcast_push'; end if;

  -- 5) Cerrar sesión quita el token
  perform public.unregister_push_token('ExponentPushToken[abcdefghij1234567890]');
  reset role;
  if (select count(*) from public.push_tokens) <> 0 then raise exception 'FALLO: no quitó el token'; end if;

  raise exception 'PRUEBAS OK (todo revertido)';
end $$;
