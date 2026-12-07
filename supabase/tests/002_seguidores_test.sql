-- =====================================================================
-- ZONE · Prueba automática de seguidores, solicitudes y bloqueos
-- Pégala en Supabase → SQL Editor → Run (después de la migración 002).
--
-- Crea 3 usuarios falsos, prueba las reglas y SIEMPRE se deshace sola:
-- no deja nada guardado. Al final debe mostrar un "error" que dice
--   PRUEBAS OK (todo revertido)
-- Eso es el éxito. Si dice FALLO: <algo>, mándame ese mensaje.
-- =====================================================================
do $$
declare
  a uuid := gen_random_uuid();   -- cuenta pública
  b uuid := gen_random_uuid();   -- cuenta privada
  c uuid := gen_random_uuid();   -- cuenta pública
  r text;
  n int;
  denied boolean;

begin
  insert into auth.users (id, email, raw_user_meta_data) values
    (a, 'zone_test_a@example.invalid', '{"username":"zt_a","display_name":"Test A"}'),
    (b, 'zone_test_b@example.invalid', '{"username":"zt_b","display_name":"Test B"}'),
    (c, 'zone_test_c@example.invalid', '{"username":"zt_c","display_name":"Test C"}');

  if (select count(*) from public.profiles where id in (a, b, c)) <> 3 then
    raise exception 'FALLO: no se crearon los 3 perfiles automáticamente';
  end if;
  update public.profiles set is_private = true where id = b;

  -- ===== Como A =====
  perform set_config('request.jwt.claims', json_build_object('sub', a::text, 'role', 'authenticated')::text, true);
  set local role authenticated;

  r := public.follow_user(b);
  if r <> 'requested' then raise exception 'FALLO: seguir cuenta privada debía dar requested y dio %', r; end if;
  r := public.follow_user(c);
  if r <> 'following' then raise exception 'FALLO: seguir cuenta pública debía dar following y dio %', r; end if;
  r := public.follow_user(c);   -- repetir no debe duplicar
  if r <> 'following' then raise exception 'FALLO: seguir dos veces'; end if;

  begin
    perform public.follow_user(a);
    raise exception 'FALLO: me pude seguir a mí mismo';
  exception when others then
    if sqlerrm <> 'zone_self' then raise; end if;
  end;

  denied := false;
  begin
    insert into public.follows (follower_id, following_id) values (a, b);
  exception when insufficient_privilege then denied := true; end;
  if not denied then raise exception 'FALLO: pude insertar en follows directamente'; end if;

  denied := false;
  begin
    update public.profiles set followers_count = 999 where id = a;
  exception when insufficient_privilege then denied := true; end;
  if not denied then raise exception 'FALLO: pude modificar mis contadores'; end if;

  denied := false;
  begin
    update public.profiles set is_verified = true where id = a;
  exception when insufficient_privilege then denied := true; end;
  if not denied then raise exception 'FALLO: pude darme la insignia de verificado'; end if;

  select count(*) into n from public.profiles where id = b;   -- los perfiles se ven aunque sea privada
  if n <> 1 then raise exception 'FALLO: A debería ver el perfil de B'; end if;

  select count(*) into n from public.profile_private where id = c;
  if n <> 0 then raise exception 'FALLO: A pudo leer datos privados de C'; end if;

  -- ===== Como B (privada): acepta a A =====
  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', b::text, 'role', 'authenticated')::text, true);
  set local role authenticated;

  perform public.respond_follow_request(a, true);

  reset role;
  select followers_count into n from public.profiles where id = b;
  if n <> 1 then raise exception 'FALLO: B debía tener 1 seguidor y tiene %', n; end if;
  select following_count into n from public.profiles where id = a;
  if n <> 2 then raise exception 'FALLO: A debía seguir a 2 y sigue a %', n; end if;

  -- ===== Como C: bloquea a A =====
  perform set_config('request.jwt.claims', json_build_object('sub', c::text, 'role', 'authenticated')::text, true);
  set local role authenticated;
  perform public.block_user(a);

  reset role;
  select followers_count into n from public.profiles where id = c;
  if n <> 0 then raise exception 'FALLO: al bloquear, C debía quedar con 0 seguidores y tiene %', n; end if;
  select following_count into n from public.profiles where id = a;
  if n <> 1 then raise exception 'FALLO: A debía seguir a 1 tras el bloqueo y sigue a %', n; end if;

  -- ===== Como A: ya no ve a C ni puede seguirlo =====
  perform set_config('request.jwt.claims', json_build_object('sub', a::text, 'role', 'authenticated')::text, true);
  set local role authenticated;

  select count(*) into n from public.profiles where id = c;
  if n <> 0 then raise exception 'FALLO: A todavía ve el perfil de C que lo bloqueó'; end if;
  begin
    perform public.follow_user(c);
    raise exception 'FALLO: A pudo seguir a quien lo bloqueó';
  exception when others then
    if sqlerrm not in ('zone_blocked', 'zone_not_found') then raise; end if;
  end;

  -- ===== Como un usuario sin sesión (anon): no ve nada =====
  reset role;
  set local role anon;
  denied := false;
  begin
    perform 1 from public.profiles limit 1;
  exception when insufficient_privilege then denied := true; end;
  if not denied then raise exception 'FALLO: un visitante sin sesión pudo leer profiles'; end if;

  reset role;
  raise exception 'PRUEBAS OK (todo revertido)';
end;
$$;
