-- Prueba de estadísticas (después de la migración 031). Éxito = "error": PRUEBAS OK (todo revertido)
do $$
declare
  a uuid := gen_random_uuid(); b uuid := gen_random_uuid(); c uuid := gen_random_uuid();
  p uuid; pf uuid; v bigint; n int;
begin
  insert into auth.users (id, email, raw_user_meta_data) values
    (a, 'zone_test_a@example.invalid', '{"username":"zt_est_a"}'),
    (b, 'zone_test_b@example.invalid', '{"username":"zt_est_b"}'),
    (c, 'zone_test_c@example.invalid', '{"username":"zt_est_c"}');
  insert into public.posts (user_id, description, media_type, visibility) values (a, 'pública', 'text', 'public') returning id into p;
  insert into public.posts (user_id, description, media_type, visibility) values (a, 'solo seguidores', 'text', 'followers') returning id into pf;

  -- B ve dos veces la pública y la de seguidores (que no puede ver): cuenta una sola vez la pública
  perform set_config('request.jwt.claims', json_build_object('sub', b::text, 'role', 'authenticated')::text, true);
  set local role authenticated;
  perform public.record_post_views(array[p, pf]);
  perform public.record_post_views(array[p]);
  -- C también la ve
  perform set_config('request.jwt.claims', json_build_object('sub', c::text, 'role', 'authenticated')::text, true);
  perform public.record_post_views(array[p]);
  -- El autor ve la suya: no cuenta
  perform set_config('request.jwt.claims', json_build_object('sub', a::text, 'role', 'authenticated')::text, true);
  perform public.record_post_views(array[p]);

  select views into v from public.post_stats(p);
  if v is distinct from 2 then raise exception 'FALLO: debía haber 2 vistas únicas (%)', v; end if;
  select views into v from public.post_stats(pf);
  if v is distinct from 0 then raise exception 'FALLO: contó una vista de una publicación que no podía ver (%)', v; end if;

  -- Otra persona no ve las cifras de una publicación ajena
  perform set_config('request.jwt.claims', json_build_object('sub', b::text, 'role', 'authenticated')::text, true);
  select count(*) into n from public.post_stats(p);
  if n <> 0 then raise exception 'FALLO: B vio las estadísticas de A'; end if;
  -- Y no puede leer la tabla directamente
  begin perform 1 from public.post_views limit 1; n := 1; exception when insufficient_privilege then n := 0; end;
  if n = 1 then raise exception 'FALLO: leyó post_views directamente'; end if;

  reset role;
  raise exception 'PRUEBAS OK (todo revertido)';
end $$;
