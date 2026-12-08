-- =====================================================================
-- ZONE · Prueba automática de publicaciones, comentarios, likes y guardados
-- Pégala en Supabase → SQL Editor → Run (después de la migración 003).
-- Crea usuarios falsos, prueba las reglas y SIEMPRE se deshace sola.
-- Éxito = un "error" que dice:  PRUEBAS OK (todo revertido)
-- Si dice FALLO: <algo>, mándame ese mensaje.
-- =====================================================================
do $$
declare
  a uuid := gen_random_uuid();   -- cuenta pública, autor
  b uuid := gen_random_uuid();   -- cuenta privada
  c uuid := gen_random_uuid();   -- lector
  p_pub uuid;
  p_fol uuid;
  p_priv uuid;
  cm uuid;
  r text;
  n int;
  denied boolean;
begin
  insert into auth.users (id, email, raw_user_meta_data) values
    (a, 'zone_test_a@example.invalid', '{"username":"zt_a"}'),
    (b, 'zone_test_b@example.invalid', '{"username":"zt_b"}'),
    (c, 'zone_test_c@example.invalid', '{"username":"zt_c"}');
  update public.profiles set is_private = true where id = b;

  if (select count(*) from storage.buckets where id in ('avatars', 'posts')) <> 2 then
    raise exception 'FALLO: faltan los buckets avatars/posts';
  end if;

  -- ===== Como A: publica =====
  perform set_config('request.jwt.claims', json_build_object('sub', a::text, 'role', 'authenticated')::text, true);
  set local role authenticated;

  insert into public.posts (user_id, description, media_type, visibility)
    values (a, 'post publico', 'text', 'public') returning id into p_pub;
  insert into public.posts (user_id, description, media_type, visibility)
    values (a, 'post solo seguidores', 'text', 'followers') returning id into p_fol;

  denied := false;
  begin   -- foto apuntando a la carpeta de otro usuario
    insert into public.posts (user_id, media_type, media_path) values (a, 'image', b::text || '/x/foto.jpg');
  exception when check_violation then denied := true; end;
  if not denied then raise exception 'FALLO: pude apuntar a archivos de otro usuario'; end if;

  denied := false;
  begin   -- publicar como otra persona
    insert into public.posts (user_id, description, media_type) values (b, 'suplantado', 'text');
  exception when insufficient_privilege then denied := true; end;
  if not denied then raise exception 'FALLO: pude publicar a nombre de otro usuario'; end if;

  denied := false;
  begin   -- texto vacío
    insert into public.posts (user_id, description, media_type) values (a, '   ', 'text');
  exception when check_violation then denied := true; end;
  if not denied then raise exception 'FALLO: pude publicar un texto vacío'; end if;

  -- ===== Como B (privada): publica =====
  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', b::text, 'role', 'authenticated')::text, true);
  set local role authenticated;
  insert into public.posts (user_id, description, media_type, visibility)
    values (b, 'post de cuenta privada', 'text', 'public') returning id into p_priv;

  reset role;
  select posts_count into n from public.profiles where id = a;
  if n <> 2 then raise exception 'FALLO: A debía tener 2 publicaciones y tiene %', n; end if;

  -- ===== Como C (no sigue a nadie) =====
  perform set_config('request.jwt.claims', json_build_object('sub', c::text, 'role', 'authenticated')::text, true);
  set local role authenticated;

  select count(*) into n from public.posts where user_id = a;
  if n <> 1 then raise exception 'FALLO: C debía ver 1 post de A (el público) y ve %', n; end if;
  select count(*) into n from public.posts where id = p_priv;
  if n <> 0 then raise exception 'FALLO: C ve un post de una cuenta privada que no sigue'; end if;

  -- likes
  insert into public.post_likes (post_id, user_id) values (p_pub, c);
  denied := false;
  begin
    insert into public.post_likes (post_id, user_id) values (p_pub, c);
  exception when unique_violation then denied := true; end;
  if not denied then raise exception 'FALLO: like duplicado permitido'; end if;

  denied := false;
  begin   -- like a un post que no puede ver
    insert into public.post_likes (post_id, user_id) values (p_fol, c);
  exception when insufficient_privilege then denied := true; end;
  if not denied then raise exception 'FALLO: C dio like a un post que no puede ver'; end if;

  denied := false;
  begin   -- like a nombre de otro
    insert into public.post_likes (post_id, user_id) values (p_pub, a);
  exception when insufficient_privilege then denied := true; end;
  if not denied then raise exception 'FALLO: C dio like a nombre de A'; end if;

  -- comentarios
  insert into public.comments (post_id, user_id, content) values (p_pub, c, 'buen post')
    returning id into cm;

  denied := false;
  begin   -- comentar un post que no ve
    insert into public.comments (post_id, user_id, content) values (p_fol, c, 'intruso');
  exception when insufficient_privilege then denied := true; end;
  if not denied then raise exception 'FALLO: C comentó un post que no puede ver'; end if;

  -- guardar
  insert into public.saved_posts (user_id, post_id) values (c, p_pub);
  denied := false;
  begin
    insert into public.saved_posts (user_id, post_id) values (c, p_priv);
  exception when insufficient_privilege then denied := true; end;
  if not denied then raise exception 'FALLO: C guardó un post que no puede ver'; end if;

  -- contadores y edición ajena
  denied := false;
  begin
    update public.posts set likes_count = 999 where id = p_pub;
  exception when insufficient_privilege then denied := true; end;
  if not denied then raise exception 'FALLO: pude modificar likes_count'; end if;

  update public.posts set description = 'hackeado' where id = p_pub;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FALLO: C pudo editar un post de A'; end if;
  delete from public.posts where id = p_pub;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FALLO: C pudo borrar un post de A'; end if;

  reset role;
  select likes_count into n from public.posts where id = p_pub;
  if n <> 1 then raise exception 'FALLO: el post debía tener 1 like y tiene %', n; end if;
  select comments_count into n from public.posts where id = p_pub;
  if n <> 1 then raise exception 'FALLO: el post debía tener 1 comentario y tiene %', n; end if;

  -- ===== Como C: sigue a A, ahora ve también el post "followers" =====
  perform set_config('request.jwt.claims', json_build_object('sub', c::text, 'role', 'authenticated')::text, true);
  set local role authenticated;
  r := public.follow_user(a);
  select count(*) into n from public.posts where user_id = a;
  if n <> 2 then raise exception 'FALLO: siguiendo a A, C debía ver 2 posts y ve %', n; end if;

  select count(*) into n from public.feed_following();
  if n <> 2 then raise exception 'FALLO: feed_following debía dar 2 y dio %', n; end if;

  -- ===== Como A: borra el comentario de C (es el dueño del post) =====
  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', a::text, 'role', 'authenticated')::text, true);
  set local role authenticated;
  delete from public.comments where id = cm;
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'FALLO: el dueño del post no pudo borrar un comentario'; end if;

  -- ===== A bloquea a C: C deja de ver sus posts =====
  perform public.block_user(c);
  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', c::text, 'role', 'authenticated')::text, true);
  set local role authenticated;
  select count(*) into n from public.posts where user_id = a;
  if n <> 0 then raise exception 'FALLO: C sigue viendo posts de quien lo bloqueó (%)', n; end if;

  -- ===== Sin sesión =====
  reset role;
  set local role anon;
  denied := false;
  begin
    perform 1 from public.posts limit 1;
  exception when insufficient_privilege then denied := true; end;
  if not denied then raise exception 'FALLO: un visitante pudo leer posts'; end if;

  reset role;
  raise exception 'PRUEBAS OK (todo revertido)';
end;
$$;
