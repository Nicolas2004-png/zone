-- =====================================================================
-- ZONE · Prueba de hashtags (después de la migración 022).
-- Éxito = un "error" que dice:  PRUEBAS OK (todo revertido)
-- =====================================================================
do $$
declare
  a uuid := gen_random_uuid();
  b uuid := gen_random_uuid();
  p1 uuid;
  p2 uuid;
  n integer;
begin
  insert into auth.users (id, email, raw_user_meta_data) values
    (a, 'zone_test_a@example.invalid', '{"username":"zt_a"}'),
    (b, 'zone_test_b@example.invalid', '{"username":"zt_b"}');

  -- 1) Se detectan etiquetas (sin repetir, en minúscula, con tildes)
  insert into public.posts (user_id, description, media_type, visibility)
    values (a, 'Hola #Dibujo y #dibujo de #Añoviejo, sin etiqueta: a#b y &#x', 'text', 'public') returning id into p1;
  select count(*) into n from public.post_hashtags where post_id = p1;
  if n <> 2 then raise exception 'FALLO: se esperaban 2 etiquetas y hay %', n; end if;
  if not exists (select 1 from public.post_hashtags where post_id = p1 and tag = 'dibujo') then raise exception 'FALLO: falta #dibujo'; end if;

  -- 2) Al editar el texto se actualizan
  update public.posts set description = 'ahora #musica' where id = p1;
  if exists (select 1 from public.post_hashtags where post_id = p1 and tag = 'dibujo') then raise exception 'FALLO: quedó la etiqueta vieja'; end if;
  if not exists (select 1 from public.post_hashtags where post_id = p1 and tag = 'musica') then raise exception 'FALLO: falta la etiqueta nueva'; end if;

  -- 3) Tendencias y publicaciones por etiqueta (visto por otra persona)
  insert into public.posts (user_id, description, media_type, visibility)
    values (a, 'otra #musica', 'text', 'public') returning id into p2;
  perform set_config('request.jwt.claims', json_build_object('sub', b::text, 'role', 'authenticated')::text, true);
  set local role authenticated;
  if (select posts_count from public.trending_hashtags(5) where tag = 'musica') <> 2 then raise exception 'FALLO: conteo de tendencias'; end if;
  if (select count(*) from public.posts_by_hashtag('MUSICA')) <> 2 then raise exception 'FALLO: posts_by_hashtag'; end if;
  if (select count(*) from public.search_hashtags('mus')) <> 1 then raise exception 'FALLO: search_hashtags'; end if;

  -- 4) Una publicación solo para seguidores no se ve ni cuenta para quien no sigue
  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', a::text, 'role', 'authenticated')::text, true);
  update public.posts set visibility = 'followers' where id = p2;
  perform set_config('request.jwt.claims', json_build_object('sub', b::text, 'role', 'authenticated')::text, true);
  set local role authenticated;
  if (select count(*) from public.posts_by_hashtag('musica')) <> 1 then raise exception 'FALLO: se filtró una publicación privada'; end if;
  if (select posts_count from public.trending_hashtags(5) where tag = 'musica') <> 1 then raise exception 'FALLO: tendencias cuentan una privada'; end if;

  -- 5) Nadie puede escribir etiquetas a mano
  begin insert into public.post_hashtags (post_id, tag) values (p1, 'falsa'); n := -1;
  exception when insufficient_privilege then n := 0; end;
  if n <> 0 then raise exception 'FALLO: se pudo insertar una etiqueta directamente'; end if;

  reset role;
  raise exception 'PRUEBAS OK (todo revertido)';
end $$;
