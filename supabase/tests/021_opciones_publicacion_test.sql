-- Prueba de 021. Ejecuta TODO en una pestaña nueva del SQL Editor. No deja datos (rollback).
begin;
do $$
declare
  v_u1 uuid := gen_random_uuid(); v_u2 uuid := gen_random_uuid();
  v_post uuid; v_n int;
begin
  insert into auth.users (id, email, instance_id, aud, role) values
    (v_u1, 'p021a@test.local', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated'),
    (v_u2, 'p021b@test.local', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated');

  insert into public.posts (user_id, description, media_type, visibility, location, allow_comments)
    values (v_u1, 'sin comentarios', 'text', 'public', 'Bogotá', false) returning id into v_post;

  -- Con comentarios apagados, comentar debe fallar
  perform set_config('request.jwt.claims', json_build_object('sub', v_u2, 'role', 'authenticated')::text, true);
  set local role authenticated;
  begin
    insert into public.comments (post_id, user_id, content) values (v_post, v_u2, 'hola');
    raise exception 'PRUEBA FALLIDA: se pudo comentar con comentarios apagados';
  exception when insufficient_privilege or check_violation then null;
  end;
  reset role;

  -- Con comentarios encendidos, sí
  update public.posts set allow_comments = true where id = v_post;
  perform set_config('request.jwt.claims', json_build_object('sub', v_u2, 'role', 'authenticated')::text, true);
  set local role authenticated;
  insert into public.comments (post_id, user_id, content) values (v_post, v_u2, 'hola');
  reset role;
  select count(*) into v_n from public.comments where post_id = v_post;
  if v_n <> 1 then raise exception 'PRUEBA FALLIDA: comentario esperado'; end if;

  raise notice 'PRUEBAS OK';
end $$;
rollback;
