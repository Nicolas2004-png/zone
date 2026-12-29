-- Prueba de colecciones (después de la migración 026). Éxito = "error": PRUEBAS OK (todo revertido)
do $$
declare
  a uuid := gen_random_uuid(); b uuid := gen_random_uuid();
  p uuid; k uuid; kb uuid; r text; n int;
begin
  insert into auth.users (id, email, raw_user_meta_data) values
    (a, 'zone_test_a@example.invalid', '{"username":"zt_a"}'),
    (b, 'zone_test_b@example.invalid', '{"username":"zt_b"}');
  insert into public.posts (user_id, description, media_type, visibility) values (b, 'hola', 'text', 'public') returning id into p;

  perform set_config('request.jwt.claims', json_build_object('sub', a::text, 'role', 'authenticated')::text, true);
  set local role authenticated;
  insert into public.collections (user_id, name) values (a, '  Recetas ') returning id into k;
  if (select name from public.collections where id = k) <> 'Recetas' then raise exception 'FALLO: no limpió el nombre'; end if;
  begin insert into public.collections (user_id, name) values (a, 'recetas'); r := null;
  exception when unique_violation then r := 'dup'; end;
  if r is distinct from 'dup' then raise exception 'FALLO: aceptó nombre repetido'; end if;
  begin insert into public.collections (user_id, name) values (a, ''); r := null;
  exception when check_violation then r := 'vacio'; end;
  if r is distinct from 'vacio' then raise exception 'FALLO: aceptó nombre vacío'; end if;

  insert into public.saved_posts (user_id, post_id) values (a, p);
  update public.saved_posts set collection_id = k where user_id = a and post_id = p;
  if (select collection_id from public.saved_posts where user_id = a and post_id = p) is distinct from k then raise exception 'FALLO: no movió a la colección'; end if;

  -- Otra persona no ve mis colecciones ni puede usarlas
  reset role;
  insert into public.collections (user_id, name) values (b, 'Mía') returning id into kb;
  perform set_config('request.jwt.claims', json_build_object('sub', a::text, 'role', 'authenticated')::text, true);
  set local role authenticated;
  select count(*) into n from public.collections where user_id = b;
  if n <> 0 then raise exception 'FALLO: ve colecciones ajenas'; end if;
  begin update public.saved_posts set collection_id = kb where user_id = a and post_id = p; n := 1;
  exception when others then n := 0; end;
  if n = 1 and (select collection_id from public.saved_posts where user_id = a and post_id = p) = kb then raise exception 'FALLO: usó una colección ajena'; end if;

  -- Borrar la colección deja el guardado sin colección
  delete from public.collections where id = k;
  if (select collection_id from public.saved_posts where user_id = a and post_id = p) is not null then raise exception 'FALLO: el guardado quedó apuntando a una colección borrada'; end if;

  reset role;
  raise exception 'PRUEBAS OK (todo revertido)';
end $$;
