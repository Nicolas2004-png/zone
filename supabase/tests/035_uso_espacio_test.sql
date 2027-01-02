-- Prueba del contador de espacio (después de la migración 035). Éxito = "error": PRUEBAS OK (todo revertido)
do $$
declare a uuid := gen_random_uuid(); b uuid := gen_random_uuid(); e text; r record;
begin
  insert into auth.users (id, email, raw_user_meta_data) values
    (a, 'zone_test_a@example.invalid', '{"username":"zt_uso_a"}'),
    (b, 'zone_test_b@example.invalid', '{"username":"zt_uso_b"}');
  insert into public.admins (user_id) values (b);

  perform set_config('request.jwt.claims', json_build_object('sub', a::text, 'role', 'authenticated')::text, true);
  set local role authenticated;
  begin perform * from public.admin_usage(); e := null; exception when others then e := sqlerrm; end;
  if e is distinct from 'zone_forbidden' then raise exception 'FALLO: un usuario normal vio el uso (%)', e; end if;

  perform set_config('request.jwt.claims', json_build_object('sub', b::text, 'role', 'authenticated')::text, true);
  select * into r from public.admin_usage();
  if r.db_bytes <= 0 or r.users_count < 2 then raise exception 'FALLO: cifras raras (%, %)', r.db_bytes, r.users_count; end if;

  reset role;
  raise exception 'PRUEBAS OK (todo revertido)';
end $$;
