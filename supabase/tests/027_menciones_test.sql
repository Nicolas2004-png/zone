-- Prueba de menciones (después de la migración 027). Éxito = "error": PRUEBAS OK (todo revertido)
do $$
declare
  a uuid := gen_random_uuid(); b uuid := gen_random_uuid(); c uuid := gen_random_uuid();
  p uuid; n int;
begin
  insert into auth.users (id, email, raw_user_meta_data) values
    (a, 'zone_test_a@example.invalid', '{"username":"zt_menc_a"}'),
    (b, 'zone_test_b@example.invalid', '{"username":"zt_menc_b"}'),
    (c, 'zone_test_c@example.invalid', '{"username":"zt_menc_c"}');
  insert into public.user_settings (user_id) values (a), (b), (c) on conflict do nothing;

  -- 1) Mencionar a B en una publicación pública le crea un aviso (y a nadie más)
  insert into public.posts (user_id, description, media_type, visibility) values (a, 'hola @zt_menc_b. y @zt_menc_a', 'text', 'public') returning id into p;
  select count(*) into n from public.notifications where recipient_id = b and type = 'mention' and reference_id = p;
  if n <> 1 then raise exception 'FALLO: B no recibió la mención (%)', n; end if;
  select count(*) into n from public.notifications where recipient_id = a and type = 'mention';
  if n <> 0 then raise exception 'FALLO: te avisaste a ti mismo'; end if;

  -- 2) Editar sin cambiar la mención no repite el aviso
  update public.posts set description = 'hola de nuevo @zt_menc_b' where id = p;
  select count(*) into n from public.notifications where recipient_id = b and type = 'mention' and reference_id = p;
  if n <> 1 then raise exception 'FALLO: repitió el aviso (%)', n; end if;

  -- 3) Una mención nueva en un comentario avisa a C
  insert into public.comments (post_id, user_id, content) values (p, b, 'mira @zt_menc_c');
  select count(*) into n from public.notifications where recipient_id = c and type = 'mention' and reference_id = p;
  if n <> 1 then raise exception 'FALLO: C no recibió la mención del comentario (%)', n; end if;

  -- 4) Quien eligió "nadie" no recibe menciones
  update public.user_settings set allow_mentions_from = 'none' where user_id = c;
  insert into public.posts (user_id, description, media_type, visibility) values (a, 'otra @zt_menc_c', 'text', 'public') returning id into p;
  select count(*) into n from public.notifications where recipient_id = c and type = 'mention' and reference_id = p;
  if n <> 0 then raise exception 'FALLO: mencionó a quien lo había prohibido'; end if;

  -- 5) Solo seguidores: sin seguirlo no avisa; siguiéndolo sí
  update public.user_settings set allow_mentions_from = 'followers' where user_id = c;
  insert into public.posts (user_id, description, media_type, visibility) values (a, 'ahora @zt_menc_c', 'text', 'public') returning id into p;
  select count(*) into n from public.notifications where recipient_id = c and type = 'mention' and reference_id = p;
  if n <> 0 then raise exception 'FALLO: avisó a quien solo acepta seguidores sin seguirlo'; end if;
  insert into public.follows (follower_id, following_id) values (a, c);
  insert into public.posts (user_id, description, media_type, visibility) values (a, 'y otra vez @zt_menc_c', 'text', 'public') returning id into p;
  select count(*) into n from public.notifications where recipient_id = c and type = 'mention' and reference_id = p;
  if n <> 1 then raise exception 'FALLO: no avisó a un seguidor permitido (%)', n; end if;

  raise exception 'PRUEBAS OK (todo revertido)';
end $$;
