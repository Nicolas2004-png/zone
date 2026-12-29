-- =====================================================================
-- ZONE · Prueba de editar publicaciones (después de la migración 023).
-- Éxito = un "error" que dice:  PRUEBAS OK (todo revertido)
-- =====================================================================
do $$
declare
  a uuid := gen_random_uuid();
  b uuid := gen_random_uuid();
  p uuid;
  n integer;
  e timestamptz;
begin
  insert into auth.users (id, email, raw_user_meta_data) values
    (a, 'zone_test_a@example.invalid', '{"username":"zt_a"}'),
    (b, 'zone_test_b@example.invalid', '{"username":"zt_b"}');
  insert into public.posts (user_id, description, media_type, visibility) values (a, 'original', 'text', 'public') returning id into p;

  -- 1) El autor edita: cambia el texto y queda marcada como editada
  perform set_config('request.jwt.claims', json_build_object('sub', a::text, 'role', 'authenticated')::text, true);
  set local role authenticated;
  update public.posts set description = 'cambiado', location = 'Bogotá', allow_comments = false where id = p;
  select edited_at into e from public.posts where id = p;
  if e is null then raise exception 'FALLO: no quedó marcada como editada'; end if;
  if (select description from public.posts where id = p) <> 'cambiado' then raise exception 'FALLO: no cambió el texto'; end if;

  -- 2) Cambiar solo ajustes (sin tocar el texto) no la marca de nuevo
  update public.posts set allow_comments = true where id = p;
  if (select edited_at from public.posts where id = p) is distinct from e then raise exception 'FALLO: cambió edited_at sin editar el texto'; end if;

  -- 3) Otra persona no puede editarla
  perform set_config('request.jwt.claims', json_build_object('sub', b::text, 'role', 'authenticated')::text, true);
  update public.posts set description = 'hackeado' where id = p;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FALLO: otra persona pudo editar'; end if;

  -- 4) No se puede cambiar el autor ni los contadores
  perform set_config('request.jwt.claims', json_build_object('sub', a::text, 'role', 'authenticated')::text, true);
  begin update public.posts set likes_count = 999 where id = p; n := -1;
  exception when insufficient_privilege then n := 0; end;
  if n <> 0 then raise exception 'FALLO: pude cambiar los me gusta'; end if;

  reset role;
  raise exception 'PRUEBAS OK (todo revertido)';
end $$;
